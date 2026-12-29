import { expect } from "chai";
import { describe, it } from "mocha";
import { network } from "hardhat";

const { ethers } = await network.create();

const CAPACITY = 11n;
const UNIT_PRICE = 4n;

type ContractName = "WorkshopBooking" | "WorkshopBookingImmutable";

async function deployFreshWorkshop(contractName: ContractName) {
  const [owner, studentA, studentB] = await ethers.getSigners();
  const workshop: any = await ethers.deployContract(
    contractName,
    [CAPACITY, UNIT_PRICE],
    owner,
  );
  await workshop.waitForDeployment();
  return { workshop, owner, studentA, studentB };
}

function registerWorkshopTests(contractName: ContractName): void {
  describe(`${contractName} - T1 to T10 regression suite`, function () {
    it("T1 - deploys with valid parameters and rejects zero capacity or price", async function () {
      const { workshop, owner, studentA } = await deployFreshWorkshop(contractName);

      expect(await workshop.owner()).to.equal(owner.address);
      expect(await workshop.capacity()).to.equal(CAPACITY);
      expect(await workshop.unitPrice()).to.equal(UNIT_PRICE);
      expect(await workshop.totalBooked()).to.equal(0n);
      expect(await workshop.availableSeats()).to.equal(CAPACITY);
      expect(await workshop.credits(studentA.address)).to.equal(0n);
      expect(await workshop.seats(studentA.address)).to.equal(0n);

      const factory = await ethers.getContractFactory(contractName, owner);
      await expect(factory.deploy(0n, UNIT_PRICE)).to.be.revertedWith(
        "Capacity must be positive",
      );
      await expect(factory.deploy(CAPACITY, 0n)).to.be.revertedWith(
        "Unit price must be positive",
      );
    });

    it("T2 - allows the owner to grant credits and emits the correct event", async function () {
      const { workshop, studentA } = await deployFreshWorkshop(contractName);
      const grantAmount = 3n * UNIT_PRICE;

      await expect(workshop.grantCredits(studentA.address, grantAmount))
        .to.emit(workshop, "CreditsGranted")
        .withArgs(studentA.address, grantAmount);

      expect(await workshop.credits(studentA.address)).to.equal(12n);
    });

    it("T3 - rejects credit grants from non-owners, to zero address, and with zero amount", async function () {
      const { workshop, studentA } = await deployFreshWorkshop(contractName);

      await expect(
        workshop.connect(studentA).grantCredits(studentA.address, 4n),
      )
        .to.be.revertedWithCustomError(workshop, "OwnableUnauthorizedAccount")
        .withArgs(studentA.address);

      await expect(
        workshop.grantCredits(ethers.ZeroAddress, 4n),
      ).to.be.revertedWith("Invalid student address");

      await expect(
        workshop.grantCredits(studentA.address, 0n),
      ).to.be.revertedWith("Amount must be positive");

      expect(await workshop.credits(studentA.address)).to.equal(0n);
      expect(await workshop.totalBooked()).to.equal(0n);
      expect(await workshop.availableSeats()).to.equal(CAPACITY);
    });

    it("T4 - lets Student A book two seats and emits the correct booking event", async function () {
      const { workshop, studentA } = await deployFreshWorkshop(contractName);
      await workshop.grantCredits(studentA.address, 12n);

      await expect(workshop.connect(studentA).book(2n))
        .to.emit(workshop, "SeatsBooked")
        .withArgs(studentA.address, 2n, 8n);

      expect(await workshop.credits(studentA.address)).to.equal(4n);
      expect(await workshop.seats(studentA.address)).to.equal(2n);
      expect(await workshop.totalBooked()).to.equal(2n);
      expect(await workshop.availableSeats()).to.equal(9n);
    });

    it("T5 - accumulates repeated bookings without changing Student B's balances", async function () {
      const { workshop, studentA, studentB } = await deployFreshWorkshop(contractName);
      await workshop.grantCredits(studentA.address, 20n);
      await workshop.grantCredits(studentB.address, 12n);

      await expect(workshop.connect(studentA).book(1n))
        .to.emit(workshop, "SeatsBooked")
        .withArgs(studentA.address, 1n, 4n);
      await expect(workshop.connect(studentA).book(1n))
        .to.emit(workshop, "SeatsBooked")
        .withArgs(studentA.address, 1n, 4n);

      expect(await workshop.credits(studentA.address)).to.equal(12n);
      expect(await workshop.seats(studentA.address)).to.equal(2n);
      expect(await workshop.credits(studentB.address)).to.equal(12n);
      expect(await workshop.seats(studentB.address)).to.equal(0n);
      expect(await workshop.totalBooked()).to.equal(2n);
      expect(await workshop.availableSeats()).to.equal(9n);
    });

    it("T6 - rejects booking zero seats and leaves state unchanged", async function () {
      const { workshop, studentA } = await deployFreshWorkshop(contractName);
      await workshop.grantCredits(studentA.address, 12n);

      await expect(
        workshop.connect(studentA).book(0n),
      ).to.be.revertedWith("Quantity must be positive");

      expect(await workshop.credits(studentA.address)).to.equal(12n);
      expect(await workshop.seats(studentA.address)).to.equal(0n);
      expect(await workshop.totalBooked()).to.equal(0n);
      expect(await workshop.availableSeats()).to.equal(CAPACITY);
    });

    it("T7 - rejects booking when the student has insufficient credits", async function () {
      const { workshop, studentA } = await deployFreshWorkshop(contractName);
      await workshop.grantCredits(studentA.address, 3n);

      await expect(
        workshop.connect(studentA).book(1n),
      ).to.be.revertedWith("Insufficient credits");

      expect(await workshop.credits(studentA.address)).to.equal(3n);
      expect(await workshop.seats(studentA.address)).to.equal(0n);
      expect(await workshop.totalBooked()).to.equal(0n);
      expect(await workshop.availableSeats()).to.equal(CAPACITY);
    });

    it("T8 - rejects booking above remaining capacity even when credits are sufficient", async function () {
      const { workshop, studentA } = await deployFreshWorkshop(contractName);
      await workshop.grantCredits(studentA.address, 100n);
      await workshop.connect(studentA).book(10n);

      const creditsBefore = await workshop.credits(studentA.address);
      const seatsBefore = await workshop.seats(studentA.address);
      const totalBefore = await workshop.totalBooked();
      const availableBefore = await workshop.availableSeats();

      await expect(
        workshop.connect(studentA).book(2n),
      ).to.be.revertedWith("Not enough available seats");

      expect(await workshop.credits(studentA.address)).to.equal(creditsBefore);
      expect(await workshop.seats(studentA.address)).to.equal(seatsBefore);
      expect(await workshop.totalBooked()).to.equal(totalBefore);
      expect(await workshop.availableSeats()).to.equal(availableBefore);
    });

    it("T9 - partially cancels a booking, refunds credits, and emits the cancellation event", async function () {
      const { workshop, studentA } = await deployFreshWorkshop(contractName);
      await workshop.grantCredits(studentA.address, 12n);
      await workshop.connect(studentA).book(3n);

      await expect(workshop.connect(studentA).cancel(1n))
        .to.emit(workshop, "SeatsCancelled")
        .withArgs(studentA.address, 1n, 4n);

      expect(await workshop.credits(studentA.address)).to.equal(4n);
      expect(await workshop.seats(studentA.address)).to.equal(2n);
      expect(await workshop.totalBooked()).to.equal(2n);
      expect(await workshop.availableSeats()).to.equal(9n);
    });

    it("T10 - rejects zero cancellation, excess cancellation, and cancellation by a student with no booking", async function () {
      const { workshop, studentA, studentB } = await deployFreshWorkshop(contractName);
      await workshop.grantCredits(studentA.address, 4n);
      await workshop.connect(studentA).book(1n);

      const creditsBefore = await workshop.credits(studentA.address);
      const seatsBefore = await workshop.seats(studentA.address);
      const totalBefore = await workshop.totalBooked();
      const availableBefore = await workshop.availableSeats();

      await expect(
        workshop.connect(studentA).cancel(0n),
      ).to.be.revertedWith("Quantity must be positive");

      await expect(
        workshop.connect(studentA).cancel(2n),
      ).to.be.revertedWith("Cancellation exceeds booking");

      await expect(
        workshop.connect(studentB).cancel(1n),
      ).to.be.revertedWith("Cancellation exceeds booking");

      expect(await workshop.credits(studentA.address)).to.equal(creditsBefore);
      expect(await workshop.seats(studentA.address)).to.equal(seatsBefore);
      expect(await workshop.seats(studentB.address)).to.equal(0n);
      expect(await workshop.totalBooked()).to.equal(totalBefore);
      expect(await workshop.availableSeats()).to.equal(availableBefore);
    });
  });
}

registerWorkshopTests("WorkshopBooking");
registerWorkshopTests("WorkshopBookingImmutable");
