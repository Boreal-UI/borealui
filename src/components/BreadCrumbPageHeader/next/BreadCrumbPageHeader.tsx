"use client";

import { expandClassMap } from "@/utils/propAliases";
import { forwardRef } from "react";
import styles from "./BreadCrumbPageHeader.module.scss";
import BreadCrumbPageHeaderBase from "../BreadCrumbPageHeaderBase";
import { BreadCrumbPageHeaderProps } from "../BreadCrumbPageHeader.types";
import Breadcrumbs from "../../Breadcrumbs/next/Breadcrumbs";
import { useBorealStyleProps } from "../../../config/useBorealStyleProps";

const BreadCrumbPageHeader = forwardRef<HTMLElement, BreadCrumbPageHeaderProps>(
  (props, ref) => (
    <BreadCrumbPageHeaderBase
      {...useBorealStyleProps(props, {
        "theme": "defaultTheme",
        "variant": "defaultVariant",
        "rounding": "defaultRounding",
        "shadow": "defaultShadow"
      })}
      ref={ref}
      classMap={expandClassMap(styles)}
      BreadCrumbsComponent={Breadcrumbs}
    />
  ),
);

BreadCrumbPageHeader.displayName = "BreadCrumbPageHeader";
export default BreadCrumbPageHeader;
