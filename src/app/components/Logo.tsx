import { motion } from 'motion/react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  showText?: boolean;
}

export function Logo({ size = 'md', animated = false, showText = true }: LogoProps) {
  const sizes = {
    sm: { icon: 32, text: 'text-lg' },
    md: { icon: 48, text: 'text-2xl' },
    lg: { icon: 64, text: 'text-3xl' },
    xl: { icon: 96, text: 'text-5xl' },
  };

  const iconSize = sizes[size].icon;
  const textSize = sizes[size].text;

  const LogoImage = animated ? motion.img : 'img';
  const animationProps = animated
    ? {
        initial: { scale: 0, rotate: -20 },
        animate: { scale: 1, rotate: 0 },
        transition: { type: 'spring', stiffness: 260, damping: 20 },
      }
    : {};

  return (
    <div className="flex items-center gap-3">
      <LogoImage
        src="/logo.png"
        alt="Perfect Chat Logo"
        width={iconSize}
        height={iconSize}
        className="rounded-2xl shadow-xl glassmorphism"
        style={{
          objectFit: 'cover',
          ...((animationProps as any).style || {})
        }}
        {...animationProps}
      />

      {showText && (
        <motion.div
          initial={animated ? { opacity: 0, x: -20 } : {}}
          animate={animated ? { opacity: 1, x: 0 } : {}}
          transition={animated ? { delay: 0.3 } : {}}
          className={`${textSize} font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent`}
        >
          Perfect Chat
        </motion.div>
      )}
    </div>
  );
}
