# Blockchain Assignment 2 — Solidity Workshop Booking

**Student:** Kalkishev Daulet  
**Student ID:** 240067  
**Group:** CS-2420  
**Course:** Blockchain Practices 2026–2027

## Project overview

This project implements a Solidity smart contract for a fictional university workshop booking system. The owner grants practice credits to students. Students spend credits to reserve workshop seats and receive the same amount back when cancelling. Credits are internal contract values only: the project does not create a token or process real payments.

## Individual parameters

The last two numeric digits of Student ID `240067` are `n = 67`.

- Capacity: `C = 10 + (67 mod 6) = 11` seats.
- Price per seat: `P = 1 + (67 mod 4) = 4` credits.

These parameters are used for normal deployments, tests and gas measurements. Zero values are used only for constructor-rejection tests.

## Development environment

| Component | Version |
|---|---:|
| Windows | 11 |
| Node.js | 26.15.1 |
| npm | 11.21.3 |
| Git | 2.54.0 |
| Hardhat | 3.25.0 |
| Solidity compiler | 0.8.39 |
| OpenZeppelin Contracts | 5.6.1 |
| Hardhat Mocha + Ethers toolbox | 4.0.0 |
| TypeScript | 6.0.3 |

Dependency declarations are stored in `package.json`; `package-lock.json` records the resolved dependency versions for reproducible installation. OpenZeppelin Contracts and the Hardhat Mocha + Ethers toolbox are pinned to exact versions. Install dependencies with `npm ci`.

## Project structure

```text
240067_Blockchain_A2/
├── contracts/
│   ├── BookingMath.sol
│   ├── WorkshopBooking.sol
│   └── WorkshopBookingImmutable.sol
├── test/
│   └── WorkshopBooking.ts
├── scripts/
│   ├── deploy-trace.ts
│   └── gas-comparison.ts
├── results/
│   ├── part_d_deployment_trace.txt
│   └── part_d_gas_comparison.txt
├── hardhat.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
├── README.md
├── report.pdf
├── development-log.md
├── history.txt
└── history.bundle
```

Some final documentation/history files are produced at the end of Part E. Do not include `node_modules`, `artifacts`, `cache`, `coverage`, `.env` files or other secrets in the submitted ZIP.

## Install and run

Run all commands from the project root in PowerShell.

```powershell
npm ci
npx hardhat compile
npx hardhat test
npx hardhat test --coverage
```

Local deployment trace:

```powershell
npx hardhat run scripts/deploy-trace.ts
```

Controlled baseline-versus-immutable gas comparison:

```powershell
npx hardhat run scripts/gas-comparison.ts
```

The two Part D scripts save their outputs under `results/`.

## Implemented behaviour

- `WorkshopBooking` inherits OpenZeppelin `Ownable`; the deployer is the initial owner.
- Only the owner can grant student credits.
- Students can book seats for themselves, subject to credit and capacity checks.
- Students can cancel only their own seats; cancellation refunds the fixed seat price.
- `BookingMath.cost(quantity, price)` calculates charges and refunds.
- `positiveQuantity` rejects zero quantities.
- `CreditsGranted`, `SeatsBooked` and `SeatsCancelled` events record successful operations.
- `availableSeats()` is a read-only `view` function.
- `WorkshopBookingImmutable` is the gas-comparison variant; its only intended source-level change is that `unitPrice` is declared `immutable`.

## Recorded results

- Baseline Part C suite: 10 passing tests.
- Baseline project source coverage: 100% line and 100% statement coverage for `WorkshopBooking.sol` and `BookingMath.sol` (OpenZeppelin dependencies excluded).
- Part D regression suite: 20 passing tests across baseline and immutable contract versions.
- Local chain ID: 31337.
- D1: after granting 12 credits, Student A booked two seats and cancelled one. Final state: 8 credits, 1 seat, `totalBooked = 1`, `availableSeats = 10`.
- D2 `book(1)` receipt gas: baseline 78,634; immutable 76,534; absolute difference 2,100 gas; percentage change −2.6706% relative to baseline.
- Deployment receipt gas: baseline 973,077; immutable 969,784.

Gas results are specific to Solidity 0.8.39, optimizer disabled, EVM target Osaka and the local Hardhat network. They should not be treated as universal gas guarantees.

## Git history and reproducible submission

The assignment requires at least four meaningful commits made at real development stages. Record each actual date and short commit ID in `development-log.md`; do not invent or backdate milestones. After committing the work, export the history and bundle:

```powershell
git log --oneline --reverse > history.txt
git bundle create history.bundle --all
```

Before submission, export the final Word report as `report.pdf`, include the output evidence under `results/`, and create a ZIP named `240067_Blockchain_A2.zip`. Test the setup and commands from an extracted copy of the ZIP.

## Tool-use statement

ChatGPT was used to explain assignment requirements and Solidity concepts, assist with initial drafts of contract, test and deployment-script material, troubleshoot the Hardhat environment and dependency messages, and help organise report wording. The student installed and ran the tools locally, reviewed the actual compiler, test, coverage, deployment and gas outputs, and is responsible for understanding and verifying the submitted implementation. This use is also disclosed in the report.

## Dependency audit note

After installing the testing toolbox, the full npm development-dependency audit reported 16 findings (3 moderate and 13 high). The production-only audit command `npm audit --omit=dev` reported zero vulnerabilities. A forced dependency fix was not applied because npm proposed a breaking Hardhat major-version change. Re-run `npm audit` against the installed lockfile when reviewing the project.
