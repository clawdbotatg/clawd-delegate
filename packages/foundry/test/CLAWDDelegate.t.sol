// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../contracts/CLAWDDelegate.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockCLAWD is ERC20 {
    constructor() ERC20("CLAWD","CLAWD") { _mint(msg.sender, 100e27); }
}

contract CLAWDDelegateTest is Test {
    CLAWDDelegate public del;
    MockCLAWD public clawd;
    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address charlie = address(0xC);
    address constant DEAD = 0x000000000000000000000000000000000000dEaD;

    function setUp() public {
        clawd = new MockCLAWD();
        del = new CLAWDDelegate(address(clawd));
        clawd.transfer(alice, 1e24);
        vm.prank(alice); clawd.approve(address(del), type(uint256).max);
    }

    function test_Delegate() public {
        vm.prank(alice); del.delegate(bob);
        assertEq(del.delegateTo(alice), bob);
        assertEq(del.delegatorCount(bob), 1);
    }

    function test_Undelegate() public {
        vm.prank(alice); del.delegate(bob);
        vm.prank(alice); del.undelegate();
        assertEq(del.delegateTo(alice), address(0));
        assertEq(del.delegatorCount(bob), 0);
    }

    function test_Redelegate() public {
        vm.prank(alice); del.delegate(bob);
        vm.prank(alice); del.delegate(charlie);
        assertEq(del.delegateTo(alice), charlie);
        assertEq(del.delegatorCount(bob), 0);
        assertEq(del.delegatorCount(charlie), 1);
    }

    function test_BurnOnDelegate() public {
        uint256 deadBefore = clawd.balanceOf(DEAD);
        vm.prank(alice); del.delegate(bob);
        assertEq(clawd.balanceOf(DEAD), deadBefore + 500 * 1e18);
    }

    function test_RevertSelfDelegate() public {
        vm.prank(alice);
        vm.expectRevert(bytes("Invalid delegate"));
        del.delegate(alice);
    }

    function test_RevertUndelegateWhenNot() public {
        vm.prank(alice);
        vm.expectRevert(bytes("Not delegated"));
        del.undelegate();
    }
}
