import React from 'react';
import { Star, Calendar, User } from 'lucide-react';
import { Review } from '../types/api';

interface PublicReviewCardProps {
  review: Review;
  showPropertyName?: boolean;
  variant?: 'default' | 'compact' | 'featured';
}

export const PublicReviewCard: React.FC<PublicReviewCardProps> = ({ 
  review, 
  showPropertyName = false, 
  variant = 'default' 
}) => {
  const renderStars = (rating: number | null) => {
    if (rating === null) return null;
    
    return (
      <div className="flex items-center space-x-1">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={`w-5 h-5 ${
              index < Math.floor(rating)
                ? 'text-yellow-400 fill-current'
                : index < rating
                ? 'text-yellow-400 fill-current opacity-50'
                : 'text-gray-300'
            }`}
          />
        ))}
        <span className="ml-2 text-sm font-medium text-gray-700">
          {rating.toFixed(1)}
        </span>
      </div>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { 
      year: 'numeric', 
      month: 'long' 
    });
  };

  const getCategoryDisplayName = (category: string) => {
    const categoryMap: { [key: string]: string } = {
      'cleanliness': 'Cleanliness',
      'communication': 'Communication',
      'check_in': 'Check-in',
      'accuracy': 'Accuracy',
      'location': 'Location',
      'value': 'Value for Money',
      'respect_house_rules': 'House Rules'
    };
    return categoryMap[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (variant === 'compact') {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-gray-900">{review.guestName}</span>
                {review.rating && renderStars(review.rating)}
              </div>
              <span className="text-xs text-gray-500">{formatDate(review.submittedAt)}</span>
            </div>
            <p className="text-sm text-gray-600 line-clamp-2">{review.publicReview}</p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'featured') {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-lg border border-blue-100 p-8">
        <div className="text-center mb-6">
          {review.rating && (
            <div className="inline-flex items-center justify-center space-x-2 mb-4">
              {renderStars(review.rating)}
            </div>
          )}
          <blockquote className="text-lg italic text-gray-800 leading-relaxed">
            "{review.publicReview}"
          </blockquote>
        </div>
        
        <div className="flex items-center justify-center space-x-4 pt-6 border-t border-blue-200">
          <div className="w-12 h-12 bg-blue-200 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-blue-700" />
          </div>
          <div className="text-center">
            <div className="font-medium text-gray-900">{review.guestName}</div>
            <div className="text-sm text-gray-600 flex items-center">
              <Calendar className="w-4 h-4 mr-1" />
              {formatDate(review.submittedAt)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default variant
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-gray-600" />
          </div>
          <div>
            <h4 className="text-lg font-medium text-gray-900">{review.guestName}</h4>
            <div className="flex items-center space-x-2 mt-1">
              <Calendar className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">{formatDate(review.submittedAt)}</span>
              {review.channel && (
                <>
                  <span className="text-gray-300">•</span>
                  <span className="text-sm text-gray-600 capitalize">{review.channel}</span>
                </>
              )}
            </div>
          </div>
        </div>
        
        {showPropertyName && (
          <div className="text-right">
            <div className="text-sm text-gray-500">Property</div>
            <div className="text-sm font-medium text-gray-900">Property Name</div>
          </div>
        )}
      </div>

      {/* Rating */}
      {review.rating && (
        <div className="mb-4">
          {renderStars(review.rating)}
        </div>
      )}

      {/* Review Text */}
      <div className="mb-6">
        <p className="text-gray-700 leading-relaxed">{review.publicReview}</p>
      </div>

      {/* Category Ratings */}
      {review.categories && review.categories.length > 0 && (
        <div className="border-t border-gray-100 pt-4">
          <h5 className="text-sm font-medium text-gray-900 mb-3">Rating Breakdown</h5>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {review.categories.map((category) => (
              <div key={category.id} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {getCategoryDisplayName(category.category)}
                </span>
                <div className="flex items-center space-x-1">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      className={`w-3 h-3 ${
                        index < Math.floor(category.rating)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                  <span className="text-xs text-gray-500 ml-1">
                    {category.rating.toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
