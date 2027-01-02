import { network } from "hardhat";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const CAPACITY = 11n;
const UNIT_PRICE = 4n;
const GRANT_AMOUNT = 3n * UNIT_PRICE;

function requireReceipt<T>(receipt: T | null, label: string): T {
  if (receipt === null) throw new Error(`No receipt for ${label}`);
  return receipt;
}

async function measureVersion(
  ethers: any,
  contractName: string,
  owner: any,
  studentA: any,
): Promise<Record<string, string>> {
  const contract: any = await ethers.deployContract(
    contractName,
    [CAPACITY, UNIT_PRICE],
    owner,
  );
  await contract.waitForDeployment();

  const deployTx = contract.deploymentTransaction();
  if (!deployTx) throw new Error(`${contractName}: deployment transaction missing`);
  const deployReceipt = requireReceipt(await deployTx.wait(), `${contractName} deployment`);

  const grantTx = await contract.grantCredits(studentA.address, GRANT_AMOUNT);
  const grantReceipt = requireReceipt(await grantTx.wait(), `${contractName} grantCredits`);

  const preBookCredits = await contract.credits(studentA.address);
  const preBookSeats = await contract.seats(studentA.address);
  const preBookTotal = await contract.totalBooked();
  const preBookAvailable = await contract.availableSeats();

  const bookTx = await contract.connect(studentA).book(1n);
  const bookReceipt = requireReceipt(await bookTx.wait(), `${contractName} book(1)`);

  const postBookCredits = await contract.credits(studentA.address);
  const postBookSeats = await contract.seats(studentA.address);
  const postBookTotal = await contract.totalBooked();
  const postBookAvailable = await contract.availableSeats();

  return {
    contractName,
    contractAddress: await contract.getAddress(),
    ownerAddress: owner.address,
    studentAAddress: studentA.address,
    constructorCapacity: CAPACITY.toString(),
    constructorUnitPrice: UNIT_PRICE.toString(),
    grantAmount: GRANT_AMOUNT.toString(),
    deploymentTxHash: deployTx.hash,
    deploymentGasUsed: deployReceipt.gasUsed.toString(),
    grantTxHash: grantTx.hash,
    grantGasUsed: grantReceipt.gasUsed.toString(),
    book1TxHash: bookTx.hash,
    book1GasUsed: bookReceipt.gasUsed.toString(),
    preBookCredits: preBookCredits.toString(),
    preBookSeats: preBookSeats.toString(),
    preBookTotalBooked: preBookTotal.toString(),
    preBookAvailableSeats: preBookAvailable.toString(),
    postBookCredits: postBookCredits.toString(),
    postBookSeats: postBookSeats.toString(),
    postBookTotalBooked: postBookTotal.toString(),
    postBookAvailableSeats: postBookAvailable.toString(),
  };
}

async function main(): Promise<void> {
  const connection = await network.create();
  const { ethers } = connection;
  const [owner, studentA] = await ethers.getSigners();
  const chain = await ethers.provider.getNetwork();

  const baseline = await measureVersion(ethers, "WorkshopBooking", owner, studentA);
  const immutable = await measureVersion(
    ethers,
    "WorkshopBookingImmutable",
    owner,
    studentA,
  );

  const baselineBookGas = BigInt(baseline.book1GasUsed);
  const immutableBookGas = BigInt(immutable.book1GasUsed);
  const absoluteDifference = baselineBookGas >= immutableBookGas
    ? baselineBookGas - immutableBookGas
    : immutableBookGas - baselineBookGas;
  const percentageChange =
    Number(immutableBookGas - baselineBookGas) / Number(baselineBookGas) * 100;

  const lines = [
    "PART D2 - CONTROLLED GAS COMPARISON",
    "Blockchain Assignment 2 | Student ID: 240067",
    "============================================================",
    `Network: ${connection.networkName}`,
    `Chain ID: ${chain.chainId.toString()}`,
    `Compiler: Solidity 0.8.39`,
    `Optimizer: disabled (same for both versions)`,
    `EVM target: Osaka (same for both versions)`,
    `Capacity C: ${CAPACITY.toString()}`,
    `Unit price P: ${UNIT_PRICE.toString()}`,
    `Owner account: ${owner.address}`,
    `Student A account: ${studentA.address}`,
    `Grant to Student A in each fresh deployment: ${GRANT_AMOUNT.toString()} credits`,
    `Measured operation: first book(1) after grant`,
    "",
    "BASELINE VERSION (unitPrice in ordinary storage)",
    ...Object.entries(baseline).map(([key, value]) => `${key}: ${value}`),
    "",
    "IMMUTABLE VERSION (unitPrice declared immutable)",
    ...Object.entries(immutable).map(([key, value]) => `${key}: ${value}`),
    "",
    "COMPARISON",
    `Baseline book(1) gasUsed: ${baselineBookGas.toString()}`,
    `Immutable book(1) gasUsed: ${immutableBookGas.toString()}`,
    `Absolute difference: ${absoluteDifference.toString()}`,
    `Percentage change (immutable vs baseline): ${percentageChange.toFixed(4)}%`,
    "Formula: (immutableBookGas - baselineBookGas) / baselineBookGas * 100",
    "A negative percentage means the immutable version used less gas for book(1).",
    "A positive percentage means the immutable version used more gas for book(1).",
    "",
    "Both versions were freshly deployed using the same local network, accounts, constructor values,",
    "compiler version, optimizer setting, EVM target and initial booking state.",
    "Deployment and grant transactions were setup operations; the comparison focuses on receipt gasUsed for book(1).",
  ];

  const report = lines.join("\n");
  console.log(report);

  const resultsDir = resolve(process.cwd(), "results");
  await mkdir(resultsDir, { recursive: true });
  const outputPath = resolve(resultsDir, "part_d_gas_comparison.txt");
  await writeFile(outputPath, `${report}\n`, "utf8");
  console.log(`\nResults saved to: ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
