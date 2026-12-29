# Development Log — Blockchain Assignment 2

**Student:** Kalkishev Daulet  
**Student ID:** 240067  
**Repository:** `erodeRR/blockchain-practices`  
**Working branch:** `assignment-2`

This log records the development stages that are visible in the repository history as of 29 December 2026. Commit IDs and dates below are taken from `git log`; no earlier stages have been reconstructed or backdated.

| Date | Commit ID | Commit message | What changed and why |
|---|---|---|---|
| 2026-12-23 | `283b06e` | `Initial commit` | Created the initial GitHub repository and its starting README file. This is the repository baseline. |
| 2026-12-29 | `209dce6` | `completed Part C` | Added the Hardhat project configuration and dependency lockfiles, `.gitignore`, the `BookingMath` library, the baseline `WorkshopBooking` contract, and the TypeScript test suite for scenarios T1–T10. The commit captures the initial implementation and its automated validation together because these files were first committed after that combined work had been completed. |
| 2026-12-29 | `ea0c505` | `completed Part D` | Added the `WorkshopBookingImmutable` variant, local deployment and gas-comparison scripts, deployment/gas result files, and updated the regression test suite to run against both contract versions. The commit records the Part D experiments and their reproducible outputs. |

## Design decision and experimental evidence

The baseline contract keeps `unitPrice` as an ordinary state variable. For the controlled gas experiment, a separate `WorkshopBookingImmutable` contract was added with `unitPrice` declared as `immutable`. Keeping the baseline unchanged made it possible to compare the two implementations while holding the compiler version, optimizer setting, EVM target, constructor parameters, actors and initial booking state constant.

The recorded first `book(1)` transaction used 78,634 gas in the baseline version and 76,534 gas in the immutable version. The difference was 2,100 gas, or approximately 2.6706% less gas for the immutable version in this specific experiment. Deployment used 973,077 gas for the baseline and 969,784 gas for the immutable version. These figures are taken from `results/part_d_gas_comparison.txt` and describe this local test configuration; they are not a claim that `immutable` always reduces gas in every contract.

A further design choice was to use separate fresh deployments for the two versions and to measure the receipt's `gasUsed` for the first `book(1)` transaction after granting Student A 12 credits. This avoids comparing transactions that start from different logical states.

## Git history note

The repository history currently contains the initial repository commit and two substantive assignment commits. The Part B implementation and Part C test work were committed together in `209dce6`; they were not split into separate historical commits. This log records that fact accurately rather than inventing earlier commit IDs or dates. Any later documentation or final-submission work should be added in a new commit only after those files have actually been completed.
