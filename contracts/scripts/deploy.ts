import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Deploying SurveyPool contract...");
  console.log("Deployer address:", deployer.address);
  console.log("Deployer balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");
  
  // Signer address (same as deployer for now, can be changed later)
  const signerAddress = deployer.address;
  console.log("Signer address:", signerAddress);
  
  // Deploy SurveyPool
  const SurveyPool = await ethers.getContractFactory("SurveyPool");
  const surveyPool = await SurveyPool.deploy(signerAddress);
  
  await surveyPool.waitForDeployment();
  
  const contractAddress = await surveyPool.getAddress();
  
  console.log("\n✅ SurveyPool deployed!");
  console.log("Contract address:", contractAddress);
  console.log("Network:", (await ethers.provider.getNetwork()).name);
  console.log("Chain ID:", (await ethers.provider.getNetwork()).chainId);
  
  console.log("\n📋 Next steps:");
  console.log("1. Add to .env.local: SURVEY_POOL_ADDRESS=" + contractAddress);
  console.log("2. Add to .env.local: SIGNER_PRIVATE_KEY=<deployer_private_key>");
  console.log("3. Verify contract on BaseScan:");
  console.log(`   npx hardhat verify --network baseSepolia ${contractAddress} ${signerAddress}`);
  
  // Save deployment info
  console.log("\n📄 Deployment info:");
  console.log(JSON.stringify({
    network: "baseSepolia",
    chainId: 84532,
    contractAddress,
    signerAddress,
    deployedAt: new Date().toISOString(),
  }, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

