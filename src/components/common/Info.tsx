import React, { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInfoCircle } from "@fortawesome/free-solid-svg-icons";
import { Popover } from "./Popover";

export function Info(props: { children: ReactNode }) {
  return (
    <Popover content={props.children} placement="bottom" trigger="hover">
      <div style={{ margin: 8 }}>
        <FontAwesomeIcon icon={faInfoCircle} />
      </div>
    </Popover>
  );
}
