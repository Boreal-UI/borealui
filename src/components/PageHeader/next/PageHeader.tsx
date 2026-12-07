"use client";

import { expandClassMap } from "@/utils/propAliases";
import { forwardRef } from "react";
import styles from "./PageHeader.module.scss";
import PageHeaderBase from "../PageHeaderBase";
import { PageHeaderProps } from "../PageHeader.types";
import { useBorealStyleProps } from "../../../config/useBorealStyleProps";

const PageHeader = forwardRef<HTMLElement, PageHeaderProps>((props, ref) => (
  <PageHeaderBase {...useBorealStyleProps(props, {
    "theme": "defaultTheme",
    "variant": "defaultVariant",
    "rounding": "defaultRounding",
    "shadow": "defaultShadow"
  })} ref={ref} classMap={expandClassMap(styles)} />
));

PageHeader.displayName = "PageHeader";
export default PageHeader;
