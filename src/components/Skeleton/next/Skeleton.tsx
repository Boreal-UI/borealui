"use client";

import { expandClassMap } from "@/utils/propAliases";
import React from "react";
import styles from "./Skeleton.module.scss";
import SkeletonBase from "../SkeletonBase";
import { SkeletonProps } from "../Skeleton.types";
import { useBorealStyleProps } from "../../../config/useBorealStyleProps";

const SkeletonLoader: React.FC<SkeletonProps> = (props) => {
  return (
    <SkeletonBase
      {...useBorealStyleProps(props, {
        "rounding": "defaultRounding",
        "shadow": "defaultShadow"
      })}
      className={props.className}
      classMap={expandClassMap(styles)}
    />
  );
};
SkeletonLoader.displayName = "SkeletonLoader";
export default SkeletonLoader;
