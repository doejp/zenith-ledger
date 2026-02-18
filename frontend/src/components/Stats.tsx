'use client';

/**
 * Stats Component
 * Animated statistics display with intersection observer and counting animation
 * @module Stats
 * @version 2.5.0
 */

import { useEffect, useState, useRef, useCallback, type RefObject } from 'react';

// ... (keep existing constants)

/**
 * Parses a formatted stat value to extract the numeric part
 * @param formattedValue - Formatted value (e.g., "12,847" or "48.5K STX")
 * @returns Object containing numeric value and suffix
 */
function parseFormattedValue(formattedValue: string): { number: number; suffix: string } {
  // Handle currency/unit suffixes (e.g., "STX", "$", "%")
  const match = formattedValue.match(/^([\d.,]+[KMB]?)\s*(.*)$/);
  if (!match) return { number: 0, suffix: '' };
  
  let [_, numStr, suffix] = match;
  
  // Handle K/M/B suffixes
  let multiplier = 1;
  if (numStr.includes('K')) {
    multiplier = 1000;
    numStr = numStr.replace('K', '');
  } else if (numStr.includes('M')) {
    multiplier = 1000000;
    numStr = numStr.replace('M', '');
  } else if (numStr.includes('B')) {
    multiplier = 1000000000;
    numStr = numStr.replace('B', '');
  }
  
  // Remove commas and convert to number
  const number = parseFloat(numStr.replace(/,/g, '')) * multiplier;
  
  return { number, suffix: suffix.trim() };
}

/**
 * Formats a number with the original formatting style
 */
function formatNumber(value: number, originalFormat: string): string {
  // Preserve original formatting style
  if (originalFormat.includes('K') && value >= 1000) {
    return (value / 1000).toFixed(1) + 'K';
  } else if (originalFormat.includes('M') && value >= 1000000) {
    return (value / 1000000).toFixed(1) + 'M';
  } else {
    return value.toLocaleString();
  }
}

interface AnimatedValueProps {
  targetValue: string;
  isVisible: boolean;
  format?: StatFormat;
}

function AnimatedValue({ targetValue, isVisible, format }: AnimatedValueProps) {
  const [displayValue, setDisplayValue] = useState(targetValue);
  const animationRef = useRef<number>();
  const startTimeRef = useRef<number>();
  
  // Parse the target value
  const { number: targetNumber, suffix } = parseFormattedValue(targetValue);
  const startNumber = 0;
  
  const animateValue = useCallback((timestamp: number) => {
    if (!startTimeRef.current) {
      startTimeRef.current = timestamp;
    }
    
    const progress = timestamp - startTimeRef.current;
    const percentage = Math.min(progress / ANIMATION_DURATION, 1);
    
    // Easing function for smooth animation
    const easeOutQuart = 1 - Math.pow(1 - percentage, 3);
    
    const currentNumber = startNumber + (targetNumber - startNumber) * easeOutQuart;
    
    // Format the current number based on the original format
    let formattedNumber;
    if (targetNumber >= 1000000 && targetValue.includes('M')) {
      formattedNumber = (currentNumber / 1000000).toFixed(1) + 'M';
    } else if (targetNumber >= 1000 && targetValue.includes('K')) {
      formattedNumber = (currentNumber / 1000).toFixed(1) + 'K';
    } else {
      formattedNumber = Math.round(currentNumber).toLocaleString();
    }
    
    // Add suffix if present
    setDisplayValue(suffix ? `${formattedNumber} ${suffix}` : formattedNumber);
    
    if (percentage < 1) {
      animationRef.current = requestAnimationFrame(animateValue);
    } else {
      // Ensure final value matches exactly
      setDisplayValue(targetValue);
    }
  }, [targetNumber, targetValue, suffix]);
  
  useEffect(() => {
    if (isVisible) {
      animationRef.current = requestAnimationFrame(animateValue);
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isVisible, animateValue]);
  
  return <>{displayValue}</>;
}

interface StatItemProps {
  value: string;
  label: string;
  icon: string;
  delay: number;
  trend?: { value: number; isUp: boolean };
  description?: string;
  format?: StatFormat;
}

function StatItem({ value, label, icon, delay, trend, description, format }: StatItemProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setTimeout(() => {
            setIsVisible(true);
            setHasAnimated(true);
          }, delay);
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [delay, hasAnimated]);

  return (
    <div
      ref={ref}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative text-center p-6 bg-gradient-to-br from-gray-900/60 to-gray-900/30 backdrop-blur-sm rounded-2xl border border-purple-500/10 hover:border-purple-500/40 transition-all duration-500 group cursor-default overflow-hidden ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      } ${isHovered ? 'shadow-xl shadow-purple-500/10 -translate-y-1' : ''}`}
    >
      {/* Glow effect */}
      <div className={`absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 transition-opacity ${isHovered ? 'opacity-100' : 'opacity-0'}`} />
      
      <div className="relative z-10">
        <div className={`text-4xl mb-3 transform transition-transform duration-300 ${isHovered ? 'scale-110' : ''}`}>{icon}</div>
        <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
          <AnimatedValue targetValue={value} isVisible={isVisible} format={format} />
        </div>
        <div className="text-gray-400 mt-2 text-sm uppercase tracking-wider font-medium">{label}</div>
        
        {/* Trend indicator */}
        {trend && (
          <div className={`mt-3 inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
            trend.isUp 
              ? 'bg-green-500/10 text-green-400' 
              : 'bg-red-500/10 text-red-400'
          }`}>
            <span>{trend.isUp ? '↑' : '↓'}</span>
            <span>{trend.value}%</span>
            <span className="text-gray-500">24h</span>
          </div>
        )}
        
        {/* Description on hover */}
        {description && (
          <div className={`mt-3 text-xs text-gray-500 transition-all duration-300 ${isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
            {description}
          </div>
        )}
      </div>
    </div>
  );
}

// ... (keep the main Stats component with same stats array)
