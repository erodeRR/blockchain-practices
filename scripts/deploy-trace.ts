import { network } from "hardhat";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const CAPACITY = 11n;
const UNIT_PRICE = 4n;
const STUDENT_A_GRANT = 3n * UNIT_PRICE;

function requireReceipt<T>(receipt: T | null, label: string): T {
  if (receipt === null) {
    throw new Error(`No transaction receipt was returned for ${label}`);
  }
  return receipt;
}

function findEvent(contract: any, receipt: any, eventName: string): string {
  for (const log of receipt.logs) {
    try {
      const parsed = contract.interface.parseLog({
        topics: log.topics,
        data: log.data,
      });
      if (parsed?.name === eventName) {
        const args = Array.from(parsed.args).map((value: any) =>
          typeof value === "bigint" ? value.toString() : String(value),
        );
        return `${eventName}(${args.join(", ")})`;
      }
    } catch {
      // Ignore logs that do not belong to this contract interface.
    }
  }
  return `${eventName}: NOT FOUND`;
}

async function readState(contract: any, studentAAddress: string): Promise<string> {
  const [credits, seats, totalBooked, availableSeats] = await Promise.all([
    contract.credits(studentAAddress),
    contract.seats(studentAAddress),
    contract.totalBooked(),
    contract.availableSeats(),
  ]);

  return [
    `Student A credits: ${credits.toString()}`,
    `Student A seats: ${seats.toString()}`,
    `totalBooked: ${totalBooked.toString()}`,
    `availableSeats: ${availableSeats.toString()}`,
  ].join("\n");
}

function txDetails(label: string, tx: any, receipt: any, eventLine?: string): string {
  const lines = [
    label,
    `Transaction hash: ${tx.hash}`,
    `gasUsed: ${receipt.gasUsed.toString()}`,
  ];
  if (eventLine) lines.push(`Event: ${eventLine}`);
  return lines.join("\n");
}

async function main(): Promise<void> {
  const connection = await network.create();
  const { ethers } = connection;
  const [owner, studentA, studentB] = await ethers.getSigners();
  const chain = await ethers.provider.getNetwork();

  const workshop: any = await ethers.deployContract(
    "WorkshopBooking",
    [CAPACITY, UNIT_PRICE],
    owner,
  );
  await workshop.waitForDeployment();

  const deploymentTx = workshop.deploymentTransaction();
  if (!deploymentTx) throw new Error("Deployment transaction was not available");
  const deploymentReceipt = requireReceipt(
    await deploymentTx.wait(),
    "deployment",
  );

  const lines: string[] = [
    "PART D1 - LOCAL DEPLOYMENT TRACE",
    "Blockchain Assignment 2 | Student ID: 240067",
    "============================================================",
    `Network: ${connection.networkName}`,
    `Chain ID: ${chain.chainId.toString()}`,
    `Contract: WorkshopBooking (baseline storage version)`,
    `Contract address: ${await workshop.getAddress()}`,
    `Owner address: ${owner.address}`,
    `Student A address: ${studentA.address}`,
    `Student B address: ${studentB.address}`,
    `Constructor arguments: C=${CAPACITY.toString()}, P=${UNIT_PRICE.toString()}`,
    "",
    "DEPLOYMENT TRANSACTION",
    `Transaction hash: ${deploymentTx.hash}`,
    `gasUsed: ${deploymentReceipt.gasUsed.toString()}`,
    "",
    "INITIAL STATE",
    await readState(workshop, studentA.address),
    "",
  ];

  const grantTx = await workshop.grantCredits(studentA.address, STUDENT_A_GRANT);
  const grantReceipt = requireReceipt(await grantTx.wait(), "grantCredits");
  lines.push(
    txDetails(
      "OPERATION 1 - OWNER GRANTS STUDENT A THREE SEAT-PRICES",
      grantTx,
      grantReceipt,
      findEvent(workshop, grantReceipt, "CreditsGranted"),
    ),
    "State after grantCredits:",
    await readState(workshop, studentA.address),
    "",
  );

  const bookTx = await workshop.connect(studentA).book(2n);
  const bookReceipt = requireReceipt(await bookTx.wait(), "book(2)");
  lines.push(
    txDetails(
      "OPERATION 2 - STUDENT A BOOKS TWO SEATS",
      bookTx,
      bookReceipt,
      findEvent(workshop, bookReceipt, "SeatsBooked"),
    ),
    "State after book(2):",
    await readState(workshop, studentA.address),
    "",
  );

  const cancelTx = await workshop.connect(studentA).cancel(1n);
  const cancelReceipt = requireReceipt(await cancelTx.wait(), "cancel(1)");
  lines.push(
    txDetails(
      "OPERATION 3 - STUDENT A CANCELS ONE SEAT",
      cancelTx,
      cancelReceipt,
      findEvent(workshop, cancelReceipt, "SeatsCancelled"),
    ),
    "State after cancel(1):",
    await readState(workshop, studentA.address),
    "",
    "EXPECTED FINAL STATE",
    "Student A credits: 8",
    "Student A seats: 1",
    "totalBooked: 1",
    "availableSeats: 10",
    "Student B was not involved and should remain unchanged.",
    "",
    "NOTE: This is a local simulated EVM deployment. Accounts and balances are test-only.",
  );

  const report = lines.join("\n");
  console.log(report);

  const resultsDir = resolve(process.cwd(), "results");
  await mkdir(resultsDir, { recursive: true });
  const outputPath = resolve(resultsDir, "part_d_deployment_trace.txt");
  await writeFile(outputPath, `${report}\n`, "utf8");
  console.log(`\nResults saved to: ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
