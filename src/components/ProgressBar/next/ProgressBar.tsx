"use client";

import { expandClassMap } from "@/utils/propAliases";
import React from "react";
import BaseProgressBar from "../ProgressBarBase";
import styles from "./ProgressBar.module.scss";
import { ProgressBarProps } from "../ProgressBar.types";
import { useBorealStyleProps } from "../../../config/useBorealStyleProps";

const ProgressBar: React.FC<ProgressBarProps> = (props) => {
  return <BaseProgressBar {...useBorealStyleProps(props, {
    "theme": "defaultTheme",
    "variant": "defaultVariant",
    "size": "defaultSize",
    "rounding": "defaultRounding",
    "shadow": "defaultShadow"
  })} classMap={expandClassMap(styles)} />;
};
ProgressBar.displayName = "ProgressBar";
export default ProgressBar;
