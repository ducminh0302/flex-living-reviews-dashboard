import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Globe, Home, ToggleLeft, ToggleRight, Info } from 'lucide-react';
import { useManagerUnifiedReviews, useToggleUnifiedReviewDisplay, useBulkToggleUnifiedReviews, useGoogleReviewsAvailability } from '../hooks/useUnifiedReviews';
import UnifiedReviewsList from '../components/UnifiedReviewsList';
import { ReviewSourceBadge } from '../components/ReviewSourceBadge';
import { ErrorState, Spinner } from '../components/LoadingStates';
import { useProperty } from '../hooks/useApi';

export const UnifiedReviewsDemo: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [enableGoogleReviews, setEnableGoogleReviews] = useState(false);

  // Fetch property and reviews data
  const { data: property, isLoading: propertyLoading, error: propertyError } = useProperty(id || '');
  const { data: googleAvailability } = useGoogleReviewsAvailability(id || '');
  const { 
    data: reviewsData, 
    isLoading: reviewsLoading, 
    error: reviewsError,
    refetch 
  } = useManagerUnifiedReviews(id || '', {
    page: 1,
    limit: 50,
    enabled: !!id
  });

  // Mutations
  const toggleReviewMutation = useToggleUnifiedReviewDisplay();
  const bulkToggleMutation = useBulkToggleUnifiedReviews();

  // Handlers
  const handleToggleDisplay = (reviewId: string, selected: boolean) => {
    toggleReviewMutation.mutate({ reviewId, selectedForDisplay: selected });
  };

  const handleBulkToggle = (reviewIds: string[], selected: boolean) => {
    bulkToggleMutation.mutate({ reviewIds, selectedForDisplay: selected });
  };

  const handleRefresh = () => {
    refetch();
  };

  // Loading state
  if (propertyLoading || reviewsLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 bg-gray-100 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (propertyError || reviewsError) {
    return (
      <ErrorState
        title="Failed to load reviews"
        message={propertyError?.message || reviewsError?.message || 'Unable to load unified reviews'}
        onRetry={handleRefresh}
      />
    );
  }

  if (!property) {
    return (
      <ErrorState
        title="Property not found"
        message="The requested property could not be found."
        onRetry={() => navigate('/dashboard')}
        retryLabel="Back to Dashboard"
      />
    );
  }

  const reviews = reviewsData?.reviews || [];
  const stats = reviewsData?.statistics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/property/${id}`)}
            className="p-2 rounded-md hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Unified Reviews
            </h1>
            <p className="text-gray-600">{property.name}</p>
          </div>
        </div>

        <button
          onClick={handleRefresh}
          disabled={reviewsLoading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {reviewsLoading ? <Spinner size="sm" /> : 'Refresh'}
        </button>
      </div>

      {/* Feature Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-900 mb-1">
              Unified Review System
            </h3>
            <p className="text-sm text-blue-700 mb-3">
              This page demonstrates the unified review display system that combines reviews from multiple sources
              (Hostaway, Google Reviews, Airbnb, Booking.com) into a single interface with source attribution.
            </p>
            
            <div className="flex flex-wrap gap-2">
              <ReviewSourceBadge source="hostaway" size="sm" />
              <ReviewSourceBadge source="google" size="sm" />
              <ReviewSourceBadge source="airbnb" size="sm" />
              <ReviewSourceBadge source="booking" size="sm" />
            </div>
          </div>
        </div>
      </div>

      {/* Google Reviews Integration Control */}
      {googleAvailability && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-green-600" />
              <div>
                <h3 className="font-medium text-gray-900">Google Reviews Integration</h3>
                <p className="text-sm text-gray-600">
                  {googleAvailability.available
                    ? `Property mapped to Google Place ID: ${googleAvailability.placeId}`
                    : 'Google Place ID not available for this property'
                  }
                </p>
              </div>
            </div>
            
            {googleAvailability.available && (
              <button
                onClick={() => setEnableGoogleReviews(!enableGoogleReviews)}
                className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                {enableGoogleReviews ? (
                  <>
                    <ToggleRight className="w-5 h-5 text-green-600" />
                    Google Reviews Enabled
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-5 h-5 text-gray-400" />
                    Enable Google Reviews
                  </>
                )}
              </button>
            )}
          </div>

          {!googleAvailability.available && (
            <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm">
              <p className="text-yellow-800">
                <strong>Note:</strong> To enable Google Reviews integration, this property needs to be mapped to a Google Place ID.
                Use the <code>/api/google-places/map-properties</code> endpoint with a valid Google Places API key.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Statistics Overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <Home className="w-5 h-5 text-blue-600" />
              <div>
                <div className="text-2xl font-bold text-gray-900">{stats.totalReviews}</div>
                <div className="text-sm text-gray-600">Total Reviews</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center">
                <span className="text-xs text-white font-bold">★</span>
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {stats.averageRating.toFixed(1)}
                </div>
                <div className="text-sm text-gray-600">Average Rating</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.selectedReviews}</div>
              <div className="text-sm text-gray-600">Displayed</div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div>
              <div className="text-2xl font-bold text-gray-900">
                {Object.keys(stats.sourceDistribution).length}
              </div>
              <div className="text-sm text-gray-600">Sources</div>
            </div>
          </div>
        </div>
      )}

      {/* Source Distribution */}
      {stats && Object.keys(stats.sourceDistribution).length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-medium text-gray-900 mb-3">Review Sources</h3>
          <div className="flex flex-wrap gap-3">
            {Object.entries(stats.sourceDistribution).map(([source, count]) => (
              <div key={source} className="flex items-center gap-2">
                <ReviewSourceBadge source={source as any} size="sm" />
                <span className="text-sm text-gray-600">
                  {count} review{count !== 1 ? 's' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews List */}
      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="p-6">
          {reviews.length === 0 ? (
            <ErrorState
              title="No reviews found"
              message="This property doesn't have any reviews yet, or they haven't been loaded."
              onRetry={handleRefresh}
            />
          ) : (
            <UnifiedReviewsList
              reviews={reviews}
              showManageControls={true}
              onToggleDisplay={handleToggleDisplay}
              onBulkToggle={handleBulkToggle}
            />
          )}
        </div>
      </div>

      {/* Implementation Notes */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h3 className="font-medium text-gray-900 mb-2">Implementation Notes</h3>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• <strong>Source Attribution:</strong> Each review shows its source with colored badges</li>
          <li>• <strong>Unified Interface:</strong> All reviews use consistent UI regardless of source</li>
          <li>• <strong>Filtering & Sorting:</strong> Filter by source, rating, date, and search content</li>
          <li>• <strong>Management:</strong> Toggle visibility for public display (Hostaway reviews only)</li>
          <li>• <strong>Google Integration:</strong> Requires valid API key and property mapping</li>
          <li>• <strong>Performance:</strong> Optimized with React.memo, query caching, and virtual scrolling</li>
        </ul>
      </div>
    </div>
  );
};
