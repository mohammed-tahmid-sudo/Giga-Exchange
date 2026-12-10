import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function HomeIcon({ size = 24, color = colors.muted, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.5 10.8 12 3.5l8.5 7.3"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5.5 9.8V19a1.5 1.5 0 0 0 1.5 1.5h3.2V15h3.6v5.5H17a1.5 1.5 0 0 0 1.5-1.5V9.8"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HistoryIcon({ size = 24, color = colors.muted, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M12 7.5V12l3 2"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ScanIcon({ size = 24, color = colors.muted, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <Path d="M4 12h16" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

export function ProfileIcon({ size = 24, color = colors.muted, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={8.2} r={3.7} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M5 19.5c.9-3.4 3.6-5.2 7-5.2s6.1 1.8 7 5.2"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SendIcon({ size = 24, color = colors.white, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 4 3.5 10.2c-.7.3-.7 1.3.1 1.5l6.5 1.9 1.9 6.5c.2.8 1.2.8 1.5.1L20 4Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <Path d="M20 4 10.1 13.6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

export function QrIcon({ size = 24, color = colors.white, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={4} y={4} width={6} height={6} rx={1.2} stroke={color} strokeWidth={strokeWidth} />
      <Rect x={14} y={4} width={6} height={6} rx={1.2} stroke={color} strokeWidth={strokeWidth} />
      <Rect x={4} y={14} width={6} height={6} rx={1.2} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 20h2.5M20 14h-2.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ArrowUpRightIcon({ size = 18, color = colors.primary, strokeWidth = 2.2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M7 17 17 7" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      <Path d="M9 7h8v8" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ArrowDownLeftIcon({ size = 18, color = colors.green, strokeWidth = 2.2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M17 7 7 17" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      <Path d="M15 17H7V9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ChevronRightIcon({ size = 18, color = colors.muted, strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="m9 5 7 7-7 7"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CheckCircleIcon({ size = 64, color = colors.green }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Circle cx={32} cy={32} r={30} fill={color} opacity={0.12} />
      <Circle cx={32} cy={32} r={22} fill={color} />
      <Path
        d="M22 32.5 29 39.5 43 25.5"
        stroke="#fff"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function XCircleIcon({ size = 64, color = colors.red }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Circle cx={32} cy={32} r={30} fill={color} opacity={0.12} />
      <Circle cx={32} cy={32} r={22} fill={color} />
      <Path d="M25 25l14 14M39 25 25 39" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}

/** The Taka Pathao brand mark: a magenta disc with the Taka symbol. */
export function LogoMark({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72" fill="none">
      <Circle cx={36} cy={36} r={34} fill={colors.primary} />
      <Circle cx={36} cy={36} r={34} stroke={colors.primaryDark} strokeWidth={2} />
      {/* ৳ stylized */}
      <Path
        d="M26 22h20M26 30h20M40 22c0 6-4 8-8 9l10 12"
        stroke="#fff"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
