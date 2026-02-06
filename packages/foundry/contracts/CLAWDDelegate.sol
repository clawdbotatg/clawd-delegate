// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title CLAWDDelegate
 * @notice Liquid delegation registry. Delegate voting power without transferring.
 *         500 CLAWD burned per delegation change.
 */
contract CLAWDDelegate {
    using SafeERC20 for IERC20;

    IERC20 public immutable clawd;
    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;
    uint256 public constant DELEGATION_COST = 500 * 1e18;

    uint256 public totalBurned;
    uint256 public totalDelegations;

    mapping(address => address) public delegateTo;
    mapping(address => uint256) public delegatorCount;

    event Delegated(address indexed from, address indexed to);
    event Undelegated(address indexed from, address indexed previousDelegate);

    constructor(address _clawd) {
        clawd = IERC20(_clawd);
    }

    function delegate(address to) external {
        require(to != address(0) && to != msg.sender, "Invalid delegate");

        clawd.safeTransferFrom(msg.sender, DEAD, DELEGATION_COST);
        totalBurned += DELEGATION_COST;

        address prev = delegateTo[msg.sender];
        if (prev != address(0)) {
            delegatorCount[prev]--;
        } else {
            totalDelegations++;
        }

        delegateTo[msg.sender] = to;
        delegatorCount[to]++;

        emit Delegated(msg.sender, to);
    }

    function undelegate() external {
        address prev = delegateTo[msg.sender];
        require(prev != address(0), "Not delegated");

        delegateTo[msg.sender] = address(0);
        delegatorCount[prev]--;
        totalDelegations--;

        emit Undelegated(msg.sender, prev);
    }

    function getDelegate(address user) external view returns (address) {
        return delegateTo[user];
    }

    function getDelegatorCount(address delegate_) external view returns (uint256) {
        return delegatorCount[delegate_];
    }
}
