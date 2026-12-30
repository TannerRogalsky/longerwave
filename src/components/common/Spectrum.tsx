import React, { useRef } from "react";
import { CenteredColumn, CenteredRow } from "./LayoutElements";
import { GetContrastingColors } from "./GetContrastingColors";
import { GetContrastingText } from "./GetContrastingText";
import { SpectrumValue } from "../../state/GameState";

import { useTranslation } from "react-i18next";

const GRID_MAX = 20;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgba(hex: string, alpha: number) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) {
    return `rgba(255, 255, 255, ${alpha})`;
  }
  return `rgba(${parseInt(result[1], 16)}, ${parseInt(
    result[2],
    16
  )}, ${parseInt(result[3], 16)}, ${alpha})`;
}

export function Spectrum(props: {
  spectrumCardX: [string, string];
  spectrumCardY: [string, string];
  handleValue?: SpectrumValue;
  targetValue?: SpectrumValue;
  guessingValue?: SpectrumValue;
  onChange?: (newValue: SpectrumValue) => void;
}) {
  const { t } = useTranslation();
  const gridRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const [xPrimary, xSecondary] = GetContrastingColors(
    getStringHash(props.spectrumCardX[0])
  );
  const [yPrimary, ySecondary] = GetContrastingColors(
    getStringHash(props.spectrumCardY[0])
  );
  const xPrimaryText = GetContrastingText(xPrimary);
  const xSecondaryText = GetContrastingText(xSecondary);
  const yPrimaryText = GetContrastingText(yPrimary);
  const ySecondaryText = GetContrastingText(ySecondary);

  const labelStyle: React.CSSProperties = {
    display: "inline-block",
    padding: "4px 8px",
    fontWeight: "bold",
    maxWidth: 140,
    overflowWrap: "normal",
    wordBreak: "normal",
    hyphens: "none",
    textAlign: "center",
  };

  const gridStyle: React.CSSProperties = {
    position: "relative",
    width: "100%",
    aspectRatio: "1 / 1",
    border: "1px solid black",
    backgroundColor: xPrimary,
    backgroundImage: [
      "repeating-linear-gradient(to right, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 1px, transparent 1px, transparent 5%)",
      "repeating-linear-gradient(to top, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 1px, transparent 1px, transparent 5%)",
      `linear-gradient(to top, ${hexToRgba(
        yPrimary,
        0.55
      )}, ${hexToRgba(ySecondary, 0.55)})`,
      `linear-gradient(to right, ${xPrimary}, ${xSecondary})`,
    ].join(", "),
    touchAction: props.onChange ? "none" : "auto",
    cursor: props.onChange ? "crosshair" : "default",
    userSelect: "none",
  };

  const valueFromPointer = (clientX: number, clientY: number): SpectrumValue => {
    const rect = gridRef.current!.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return props.handleValue ?? { x: 10, y: 10 };
    }
    const xRatio = (clientX - rect.left) / rect.width;
    const yRatio = 1 - (clientY - rect.top) / rect.height;
    return {
      x: clamp(Math.round(xRatio * GRID_MAX), 0, GRID_MAX),
      y: clamp(Math.round(yRatio * GRID_MAX), 0, GRID_MAX),
    };
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!props.onChange) {
      return;
    }
    props.onChange(valueFromPointer(clientX, clientY));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!props.onChange || !props.handleValue) {
      return;
    }
    let { x, y } = props.handleValue;
    if (event.key === "ArrowLeft") {
      x -= 1;
    } else if (event.key === "ArrowRight") {
      x += 1;
    } else if (event.key === "ArrowUp") {
      y += 1;
    } else if (event.key === "ArrowDown") {
      y -= 1;
    } else {
      return;
    }
    event.preventDefault();
    props.onChange({
      x: clamp(x, 0, GRID_MAX),
      y: clamp(y, 0, GRID_MAX),
    });
  };

  const renderMarker = (
    value: SpectrumValue,
    kind: "target" | "guessing" | "handle"
  ) => {
    const label =
      kind === "target"
        ? t("spectrum.target")
        : kind === "guessing"
        ? t("spectrum.guessing")
        : undefined;

    const size = kind === "handle" ? 20 : 18;
    const markerStyle: React.CSSProperties = {
      position: "absolute",
      left: -size / 2,
      top: -size / 2,
      width: size,
      height: size,
      borderRadius: "50%",
      boxSizing: "border-box",
      border: kind === "target" ? "3px solid white" : "2px solid black",
      backgroundColor:
        kind === "guessing"
          ? "#fff"
          : kind === "target"
          ? "#000"
          : "rgba(255,255,255,0.85)",
      boxShadow:
        kind === "target" ? "0 0 0 1px black" : "0 0 0 1px rgba(255,255,255,0.8)",
    };

    return (
      <div
        key={kind}
        data-testid={`spectrum-marker-${kind}`}
        style={{
          position: "absolute",
          left: `${(value.x / GRID_MAX) * 100}%`,
          top: `${((GRID_MAX - value.y) / GRID_MAX) * 100}%`,
          width: 0,
          height: 0,
          pointerEvents: "none",
          zIndex: kind === "target" ? 3 : 2,
        }}
      >
        <div style={markerStyle} />
        {label && (
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 13,
              transform: "translateX(-50%)",
              whiteSpace: "nowrap",
              fontSize: 10,
              fontWeight: "bold",
              padding: "1px 4px",
              backgroundColor: "rgba(255,255,255,0.85)",
              border: "1px solid rgba(0,0,0,0.4)",
              borderRadius: 2,
            }}
          >
            {label}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ padding: 8 }}>
      <CenteredColumn style={{ alignItems: "stretch" }}>
        <CenteredRow style={{ justifyContent: "center" }}>
          <div
            style={{
              ...labelStyle,
              backgroundColor: ySecondary,
              color: ySecondaryText,
            }}
          >
            {props.spectrumCardY[1]}
          </div>
        </CenteredRow>
        <CenteredRow style={{ alignItems: "center", flexWrap: "nowrap" }}>
          <div style={{ flex: 1, textAlign: "right", paddingRight: 8 }}>
            <div
              style={{
                ...labelStyle,
                backgroundColor: xPrimary,
                color: xPrimaryText,
              }}
            >
              {props.spectrumCardX[0]}
            </div>
          </div>
          <div
            style={{
              flex: "0 1 340px",
              width: "100%",
              maxWidth: 340,
              minWidth: 0,
            }}
          >
            <div
              ref={gridRef}
              style={gridStyle}
              role={props.onChange ? "application" : undefined}
              aria-label={t("spectrum.grid")}
              tabIndex={props.onChange ? 0 : undefined}
              onKeyDown={handleKeyDown}
              onPointerDown={(event) => {
                if (!props.onChange) {
                  return;
                }
                draggingRef.current = true;
                event.currentTarget.setPointerCapture?.(event.pointerId);
                updateFromPointer(event.clientX, event.clientY);
              }}
              onPointerMove={(event) => {
                if (!draggingRef.current) {
                  return;
                }
                updateFromPointer(event.clientX, event.clientY);
              }}
              onPointerUp={(event) => {
                draggingRef.current = false;
                event.currentTarget.releasePointerCapture?.(event.pointerId);
              }}
              onPointerCancel={() => {
                draggingRef.current = false;
              }}
              onLostPointerCapture={() => {
                draggingRef.current = false;
              }}
            >
              {props.targetValue &&
                renderMarker(props.targetValue, "target")}
              {props.guessingValue &&
                renderMarker(props.guessingValue, "guessing")}
              {props.handleValue && renderMarker(props.handleValue, "handle")}
            </div>
          </div>
          <div style={{ flex: 1, textAlign: "left", paddingLeft: 8 }}>
            <div
              style={{
                ...labelStyle,
                backgroundColor: xSecondary,
                color: xSecondaryText,
              }}
            >
              {props.spectrumCardX[1]}
            </div>
          </div>
        </CenteredRow>
        <CenteredRow style={{ justifyContent: "center" }}>
          <div
            style={{
              ...labelStyle,
              backgroundColor: yPrimary,
              color: yPrimaryText,
            }}
          >
            {props.spectrumCardY[0]}
          </div>
        </CenteredRow>
      </CenteredColumn>
    </div>
  );
}

function getStringHash(value: string) {
  let acc = 0;
  for (let i = 0; i < value.length; i++) {
    acc += value.charCodeAt(i);
  }
  return acc;
}
