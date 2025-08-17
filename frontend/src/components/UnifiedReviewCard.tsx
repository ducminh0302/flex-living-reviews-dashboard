import React, { useMemo } from 'react';
import { Star, Calendar, User, Eye, EyeOff } from 'lucide-react';
import { UnifiedReview, HostawayReview, GoogleReview } from '../types/unifiedReviews';
import { ReviewSourceBadge } from './ReviewSourceBadge';
import { format, isValid } from 'date-fns';

interface UnifiedReviewCardProps {
  review: UnifiedReview;
  variant?: 'default' | 'compact' | 'featured';
  showManageControls?: boolean;
  onToggleDisplay?: (reviewId: string, selected: boolean) => void;
  className?: string;
}

export const UnifiedReviewCard: React.FC<UnifiedReviewCardProps> = ({
  review,
  variant = 'default',
  showManageControls = false,
  onToggleDisplay,
  className = ''
}) => {
  // Memoized star rendering
  const stars = useMemo(() => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`w-4 h-4 ${
          index < Math.floor(review.rating)
            ? 'text-yellow-400 fill-current'
            : index < review.rating
            ? 'text-yellow-400 fill-current opacity-50'
            : 'text-gray-300'
        }`}
      />
    ));
  }, [review.rating]);

  // Format date based on review source
  const formatDate = (review: UnifiedReview): string => {
    if (review.source === 'google') {
      const googleReview = review as GoogleReview;
      return googleReview.relativeTimeDescription;
    } else {
      const date = new Date(review.submittedAt);
      return isValid(date) ? format(date, 'MMM d, yyyy') : 'Date unknown';
    }
  };

  // Get review content
  const getReviewContent = (): string => {
    if (review.source === 'hostaway') {
      const hostawayReview = review as HostawayReview;
      return hostawayReview.publicReview || hostawayReview.comment;
    }
    return review.comment;
  };

  // Get additional info based on source
  const getAdditionalInfo = () => {
    if (review.source === 'hostaway') {
      const hostawayReview = review as HostawayReview;
      return (
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <span className="font-medium">Channel:</span>
            <span className="capitalize">{hostawayReview.channel}</span>
          </div>
          {hostawayReview.stayDate && (
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>Stay: {format(new Date(hostawayReview.stayDate), 'MMM d, yyyy')}</span>
            </div>
          )}
        </div>
      );
    } else if (review.source === 'google') {
      const googleReview = review as GoogleReview;
      return (
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span className="font-medium">{googleReview.placeName}</span>
          {googleReview.language && (
            <span className="text-gray-500">Language: {googleReview.language.toUpperCase()}</span>
          )}
        </div>
      );
    }
    return null;
  };

  // Variant-specific styling
  const getCardStyles = () => {
    switch (variant) {
      case 'compact':
        return 'p-4';
      case 'featured':
        return 'p-6 border-l-4 border-blue-500 shadow-lg';
      default:
        return 'p-5';
    }
  };

  const getTextStyles = () => {
    switch (variant) {
      case 'compact':
        return 'text-sm';
      case 'featured':
        return 'text-base';
      default:
        return 'text-sm';
    }
  };

  const content = getReviewContent();
  const isLongContent = content.length > 200;
  const [showFullContent, setShowFullContent] = React.useState(!isLongContent);

  return (
    <div className={`
      bg-white rounded-lg border border-gray-200 hover:shadow-md transition-shadow duration-200
      ${getCardStyles()}
      ${className}
    `}>
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          {/* Author info */}
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-gray-400" />
            <div>
              <div className="font-medium text-gray-900">{review.guestName}</div>
              <div className="text-xs text-gray-500">{formatDate(review)}</div>
            </div>
          </div>
        </div>

        {/* Source badge and controls */}
        <div className="flex items-center gap-2">
          <ReviewSourceBadge source={review.source} size="sm" />
          
          {showManageControls && onToggleDisplay && (
            <button
              onClick={() => onToggleDisplay(review.id, !review.selectedForDisplay)}
              className={`
                p-1 rounded-md transition-colors
                ${review.selectedForDisplay
                  ? 'text-green-600 hover:bg-green-50'
                  : 'text-gray-400 hover:bg-gray-50'
                }
              `}
              title={review.selectedForDisplay ? 'Hide from public' : 'Show publicly'}
            >
              {review.selectedForDisplay ? (
                <Eye className="w-4 h-4" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Rating */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center">
          {stars}
        </div>
        <span className="text-sm font-medium text-gray-700">
          {review.rating.toFixed(1)}
        </span>
      </div>

      {/* Review content */}
      {content && (
        <div className="mb-3">
          <p className={`text-gray-700 leading-relaxed ${getTextStyles()}`}>
            {showFullContent ? content : `${content.substring(0, 200)}...`}
          </p>
          
          {isLongContent && (
            <button
              onClick={() => setShowFullContent(!showFullContent)}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-2"
            >
              {showFullContent ? 'Show less' : 'Read more'}
            </button>
          )}
        </div>
      )}

      {/* Category ratings for Hostaway reviews */}
      {review.source === 'hostaway' && (review as HostawayReview).reviewCategory && (
        <div className="mb-3">
          <div className="grid grid-cols-2 gap-2">
            {(review as HostawayReview).reviewCategory.slice(0, 4).map((category) => (
              <div key={category.category} className="flex items-center justify-between text-xs">
                <span className="text-gray-600 capitalize">
                  {category.category.replace('_', ' ')}
                </span>
                <div className="flex items-center gap-1">
                  <div className="flex">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < category.rating
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-gray-500 w-6 text-right">{category.rating}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Additional info */}
      <div className="pt-3 border-t border-gray-100">
        {getAdditionalInfo()}
      </div>

      {/* Featured variant highlight */}
      {variant === 'featured' && (
        <div className="absolute top-2 right-2">
          <div className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
            Featured
          </div>
        </div>
      )}
    </div>
  );
};

// Export memoized version for better performance
export default React.memo(UnifiedReviewCard, (prevProps, nextProps) => {
  return (
    prevProps.review.id === nextProps.review.id &&
    prevProps.review.selectedForDisplay === nextProps.review.selectedForDisplay &&
    prevProps.variant === nextProps.variant &&
    prevProps.showManageControls === nextProps.showManageControls
  );
});
