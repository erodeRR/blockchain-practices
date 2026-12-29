// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

library BookingMath {
    function cost(uint256 quantity, uint256 price) internal pure returns (uint256) {
        return quantity * price;
    }
}
