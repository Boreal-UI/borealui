"use client";

import { expandClassMap } from "@/utils/propAliases";
import AlertBase from "../AlertBase";
import { AlertProps } from "../Alert.types";
import styles from "./Alert.module.scss";
import { useBorealStyleProps } from "../../../config/useBorealStyleProps";

export default function Alert(props: AlertProps) {
  const scopedProps = useBorealStyleProps(props, {
    "theme": "defaultTheme",
    "rounding": "defaultRounding",
    "shadow": "defaultShadow"
  });
  return <AlertBase {...scopedProps} classMap={expandClassMap(styles)} />;
}
