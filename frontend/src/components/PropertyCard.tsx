import React, { memo, useMemo } from 'react';
import { Star, MapPin, Eye, EyeOff } from 'lucide-react';
import { Property } from '../types/api';

interface PropertyCardProps {
  property: Property;
  onClick: () => void;
}

const PropertyCardComponent: React.FC<PropertyCardProps> = ({ property, onClick }) => {
  const { reviewStats } = property;
  
  // Memoize expensive calculations
  const selectedPercentage = useMemo(() => {
    return reviewStats.totalReviews > 0 
      ? Math.round((reviewStats.selectedReviews / reviewStats.totalReviews) * 100)
      : 0;
  }, [reviewStats.totalReviews, reviewStats.selectedReviews]);

  // Memoize star rendering to avoid re-calculation on every render
  const stars = useMemo(() => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`w-4 h-4 ${
          index < Math.floor(reviewStats.averageRating)
            ? 'text-yellow-400 fill-current'
            : index < reviewStats.averageRating
            ? 'text-yellow-400 fill-current opacity-50'
            : 'text-gray-300'
        }`}
      />
    ));
  }, [reviewStats.averageRating]);

  // Helper function to render stars for categories
  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`w-3 h-3 ${
          index < Math.floor(rating)
            ? 'text-yellow-400 fill-current'
            : index < rating
            ? 'text-yellow-400 fill-current opacity-50'
            : 'text-gray-300'
        }`}
      />
    ));
  };

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
    >
      {/* Property Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {property.name}
          </h3>
          {property.address && (
            <div className="flex items-center text-sm text-gray-500">
              <MapPin className="w-4 h-4 mr-1" />
              {property.address}
            </div>
          )}
        </div>
        <div className="flex items-center ml-4">
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
            property.status === 'active'
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
          }`}>
            {property.status}
          </span>
        </div>
      </div>

      {/* Rating Overview */}
      <div className="mb-4">
        <div className="flex items-center mb-2">
          <div className="flex items-center mr-3">
            {stars}
          </div>
          <span className="text-lg font-semibold text-gray-900">
            {reviewStats.averageRating.toFixed(1)}
          </span>
          <span className="text-sm text-gray-500 ml-2">
            ({reviewStats.totalReviews} reviews)
          </span>
        </div>
      </div>

      {/* Review Statistics */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="text-2xl font-bold text-gray-900">
            {reviewStats.totalReviews}
          </div>
          <div className="text-sm text-gray-500">Total Reviews</div>
        </div>
        <div className="text-center p-3 bg-blue-50 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">
            {reviewStats.selectedReviews}
          </div>
          <div className="text-sm text-gray-500">Published</div>
        </div>
      </div>

      {/* Publication Rate */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Publication Rate</span>
          <span className="text-sm text-gray-600">{selectedPercentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${selectedPercentage}%` }}
          />
        </div>
      </div>

      {/* Category Averages */}
      {reviewStats.categoryAverages.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Category Ratings</h4>
          <div className="space-y-2">
            {reviewStats.categoryAverages.slice(0, 3).map((cat) => (
              <div key={cat.category} className="flex items-center justify-between">
                <span className="text-xs text-gray-600 capitalize">
                  {cat.category.replace('_', ' ')}
                </span>
                <div className="flex items-center">
                  <div className="flex mr-1">
                    {renderStars(cat.average)}
                  </div>
                  <span className="text-xs text-gray-500 w-8 text-right">
                    {cat.average.toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
            {reviewStats.categoryAverages.length > 3 && (
              <div className="text-xs text-gray-500 text-center">
                +{reviewStats.categoryAverages.length - 3} more categories
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Hint */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Click to manage reviews</span>
          <div className="flex items-center space-x-1">
            <Eye className="w-4 h-4" />
            <span>{reviewStats.selectedReviews}</span>
            <EyeOff className="w-4 h-4 ml-2" />
            <span>{reviewStats.totalReviews - reviewStats.selectedReviews}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Memoized component for optimal performance
export const PropertyCard = memo(PropertyCardComponent, (prevProps, nextProps) => {
  // Custom comparison function to avoid unnecessary re-renders
  return (
    prevProps.property.id === nextProps.property.id &&
    prevProps.property.updatedAt === nextProps.property.updatedAt &&
    prevProps.property.reviewStats.totalReviews === nextProps.property.reviewStats.totalReviews &&
    prevProps.property.reviewStats.selectedReviews === nextProps.property.reviewStats.selectedReviews &&
    prevProps.property.reviewStats.averageRating === nextProps.property.reviewStats.averageRating
  );
});
