/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface AtLogoProps {
  className?: string;
}

export const AtLogo: React.FC<AtLogoProps> = ({ className = 'h-7 w-7' }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="AddedTutoring AT Logo"
      className={className}
    >
      {/* Main AT Monogram */}
      <path
        d="M 4 80.5 L 40 38 C 49 26 56 21.5 66 21.5 L 84 21.5 L 77 40 L 70 40 L 70 62 C 70 72 77.5 74 85.5 68 C 81 79 74 81 68 81 C 60.5 81 57.5 74 57.5 62 L 57.5 40 C 43 44 25 61 10 80.5 Z"
        fill="currentColor"
      />
      {/* Inner Crossbar */}
      <path
        d="M 32.5 64.5 C 35 60 38.5 58 44 58 L 53.5 58 L 53.5 64.5 Z"
        fill="currentColor"
      />
    </svg>
  );
};
