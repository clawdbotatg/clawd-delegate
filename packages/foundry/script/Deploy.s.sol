//SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;
import "./DeployHelpers.s.sol";
import { DeployCLAWDDelegate } from "./DeployCLAWDDelegate.s.sol";
contract DeployScript is ScaffoldETHDeploy {
  function run() external { DeployCLAWDDelegate d = new DeployCLAWDDelegate(); d.run(); }
}
