// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title SurveyPool
 * @notice Manages survey reward pools and automatic payouts on Base Sepolia
 * @dev Uses signature verification for secure reward claims
 * 
 * Flow:
 * 1. Company creates pool with ETH via createPool()
 * 2. Participant submits survey, backend checks eligibility
 * 3. If eligible, backend generates signature
 * 4. Participant claims reward with signature via claimReward()
 */
contract SurveyPool is Ownable, ReentrancyGuard {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;
    
    struct Pool {
        uint256 totalAmount;        // Total ETH deposited
        uint256 remainingAmount;    // ETH left in pool
        uint256 rewardPerResponse;  // ETH per participant
        uint256 targetResponses;    // Max participants
        uint256 currentResponses;   // Current participants
        address creator;            // Survey creator (company)
        bool active;                // Pool is active
    }
    
    // Backend signer address (verifies eligibility)
    address public signer;
    
    // surveyId => Pool
    mapping(bytes32 => Pool) public pools;
    
    // surveyId => participant => hasClaimed
    mapping(bytes32 => mapping(address => bool)) public hasClaimed;
    
    // Used nonces to prevent replay attacks
    mapping(bytes32 => bool) public usedNonces;
    
    event SignerUpdated(address indexed oldSigner, address indexed newSigner);
    event PoolCreated(bytes32 indexed surveyId, address indexed creator, uint256 amount, uint256 targetResponses, uint256 rewardPerResponse);
    event RewardClaimed(bytes32 indexed surveyId, address indexed participant, uint256 amount);
    event PoolClosed(bytes32 indexed surveyId, uint256 refundAmount);
    
    constructor(address _signer) Ownable(msg.sender) {
        require(_signer != address(0), "Invalid signer");
        signer = _signer;
    }
    
    /**
     * @notice Update the backend signer address
     * @param _newSigner New signer address
     */
    function setSigner(address _newSigner) external onlyOwner {
        require(_newSigner != address(0), "Invalid signer");
        address oldSigner = signer;
        signer = _newSigner;
        emit SignerUpdated(oldSigner, _newSigner);
    }
    
    /**
     * @notice Create a new survey pool
     * @param surveyId Unique survey identifier (keccak256 of survey UUID)
     * @param targetResponses Maximum number of participants
     */
    function createPool(
        bytes32 surveyId,
        uint256 targetResponses
    ) external payable {
        require(msg.value > 0, "Must send ETH");
        require(targetResponses > 0, "Invalid target");
        require(!pools[surveyId].active, "Pool already exists");
        require(pools[surveyId].totalAmount == 0, "Pool was used before");
        
        uint256 rewardPerResponse = msg.value / targetResponses;
        require(rewardPerResponse > 0, "Reward too small");
        
        pools[surveyId] = Pool({
            totalAmount: msg.value,
            remainingAmount: msg.value,
            rewardPerResponse: rewardPerResponse,
            targetResponses: targetResponses,
            currentResponses: 0,
            creator: msg.sender,
            active: true
        });
        
        emit PoolCreated(surveyId, msg.sender, msg.value, targetResponses, rewardPerResponse);
    }
    
    /**
     * @notice Claim reward with backend signature
     * @param surveyId Survey identifier
     * @param nonce Unique nonce to prevent replay
     * @param signature Backend signature proving eligibility
     */
    function claimReward(
        bytes32 surveyId,
        bytes32 nonce,
        bytes calldata signature
    ) external nonReentrant {
        Pool storage pool = pools[surveyId];
        
        require(pool.active, "Pool not active");
        require(!hasClaimed[surveyId][msg.sender], "Already claimed");
        require(!usedNonces[nonce], "Nonce already used");
        require(pool.currentResponses < pool.targetResponses, "Pool exhausted");
        require(pool.remainingAmount >= pool.rewardPerResponse, "Insufficient funds");
        
        // Verify signature
        bytes32 messageHash = keccak256(abi.encodePacked(
            surveyId,
            msg.sender,
            nonce,
            block.chainid,
            address(this)
        ));
        bytes32 ethSignedHash = messageHash.toEthSignedMessageHash();
        address recoveredSigner = ethSignedHash.recover(signature);
        require(recoveredSigner == signer, "Invalid signature");
        
        // Mark as claimed and nonce as used BEFORE transfer
        hasClaimed[surveyId][msg.sender] = true;
        usedNonces[nonce] = true;
        pool.currentResponses++;
        pool.remainingAmount -= pool.rewardPerResponse;
        
        // Transfer reward
        (bool success, ) = payable(msg.sender).call{value: pool.rewardPerResponse}("");
        require(success, "Transfer failed");
        
        emit RewardClaimed(surveyId, msg.sender, pool.rewardPerResponse);
        
        // Auto-close if target reached
        if (pool.currentResponses >= pool.targetResponses) {
            pool.active = false;
        }
    }
    
    /**
     * @notice Close pool and refund remaining ETH to creator
     * @param surveyId Survey identifier
     */
    function closePool(bytes32 surveyId) external nonReentrant {
        Pool storage pool = pools[surveyId];
        
        require(pool.active, "Pool not active");
        require(msg.sender == pool.creator || msg.sender == owner(), "Not authorized");
        
        pool.active = false;
        uint256 refund = pool.remainingAmount;
        pool.remainingAmount = 0;
        
        if (refund > 0) {
            (bool success, ) = payable(pool.creator).call{value: refund}("");
            require(success, "Refund failed");
        }
        
        emit PoolClosed(surveyId, refund);
    }
    
    /**
     * @notice Check if participant can claim
     * @param surveyId Survey identifier
     * @param participant Participant address
     */
    function canClaim(bytes32 surveyId, address participant) external view returns (bool) {
        Pool memory pool = pools[surveyId];
        return pool.active && 
               !hasClaimed[surveyId][participant] && 
               pool.currentResponses < pool.targetResponses &&
               pool.remainingAmount >= pool.rewardPerResponse;
    }
    
    /**
     * @notice Get pool info
     */
    function getPool(bytes32 surveyId) external view returns (
        uint256 totalAmount,
        uint256 remainingAmount,
        uint256 rewardPerResponse,
        uint256 targetResponses,
        uint256 currentResponses,
        address creator,
        bool active
    ) {
        Pool memory pool = pools[surveyId];
        return (
            pool.totalAmount,
            pool.remainingAmount,
            pool.rewardPerResponse,
            pool.targetResponses,
            pool.currentResponses,
            pool.creator,
            pool.active
        );
    }
    
    /**
     * @notice Emergency withdraw (owner only)
     */
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No balance");
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdraw failed");
    }
    
    receive() external payable {}
}

