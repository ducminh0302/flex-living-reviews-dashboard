import React from 'react';
import { ReviewSource, getReviewSourceIcon, getReviewSourceColor, getReviewSourceLabel } from '../types/unifiedReviews';

interface ReviewSourceBadgeProps {
  source: ReviewSource;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  showLabel?: boolean;
  className?: string;
}

export const ReviewSourceBadge: React.FC<ReviewSourceBadgeProps> = ({
  source,
  size = 'md',
  showIcon = true,
  showLabel = true,
  className = ''
}) => {
  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-2 text-base'
  };

  const icon = getReviewSourceIcon(source);
  const colorClasses = getReviewSourceColor(source);
  const label = getReviewSourceLabel(source);

  return (
    <span className={`
      inline-flex items-center gap-1 rounded-full font-medium
      ${sizeClasses[size]}
      ${colorClasses}
      ${className}
    `}>
      {showIcon && <span>{icon}</span>}
      {showLabel && <span>{label}</span>}
    </span>
  );
};

// Preset configurations
export const HostawayBadge: React.FC<Omit<ReviewSourceBadgeProps, 'source'>> = (props) => (
  <ReviewSourceBadge {...props} source="hostaway" />
);

export const GoogleBadge: React.FC<Omit<ReviewSourceBadgeProps, 'source'>> = (props) => (
  <ReviewSourceBadge {...props} source="google" />
);

export const AirbnbBadge: React.FC<Omit<ReviewSourceBadgeProps, 'source'>> = (props) => (
  <ReviewSourceBadge {...props} source="airbnb" />
);

export const BookingBadge: React.FC<Omit<ReviewSourceBadgeProps, 'source'>> = (props) => (
  <ReviewSourceBadge {...props} source="booking" />
);
