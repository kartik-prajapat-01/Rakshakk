'use client';

import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface NavbarProps {
  leftContent?: ReactNode;
  centerContent?: ReactNode;
  rightContent?: ReactNode;
  className?: string;
}

export function Navbar({ leftContent, centerContent, rightContent, className = '' }: NavbarProps) {
  return (
    <motion.nav
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`navbar ${className}`}
    >
      <div className="navbar-left">
        {leftContent}
      </div>
      <div className="navbar-center">
        {centerContent}
      </div>
      <div className="navbar-right">
        {rightContent}
      </div>
    </motion.nav>
  );
}