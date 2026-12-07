import { expandClassMap } from "@/utils/propAliases";
import { forwardRef } from "react";
import DividerBase from "../DividerBase";
import "./Divider.scss";
import { DividerProps } from "../Divider.types";
import { useBorealStyleProps } from "../../../config/useBorealStyleProps";

const classes = {
  divider: "divider",
  horizontal: "divider_horizontal",
  vertical: "divider_vertical",
  dashed: "divider_dashed",
  primary: "divider_primary",
  secondary: "divider_secondary",
  tertiary: "divider_tertiary",
  quaternary: "divider_quaternary",
  clear: "divider_clear",
  success: "divider_success",
  info: "divider_info",
  warning: "divider_warning",
  error: "divider_error",
  disabled: "divider_disabled",
  glass: "divider_glass",
};

const Divider = forwardRef<HTMLDivElement, DividerProps>((props, ref) => (
  <DividerBase {...useBorealStyleProps(props, {
    "theme": "defaultTheme",
    "variant": "defaultVariant"
  })} classMap={expandClassMap(classes)} ref={ref} />
));
Divider.displayName = "Divider";
export default Divider;
