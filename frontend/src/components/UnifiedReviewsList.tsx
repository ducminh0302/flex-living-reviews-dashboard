import React, { useState, useMemo, useCallback } from 'react';
import { Filter, Search, Star } from 'lucide-react';
import { UnifiedReview, ReviewFilters, ReviewSource } from '../types/unifiedReviews';
import UnifiedReviewCard from './UnifiedReviewCard';
import { ReviewSourceBadge } from './ReviewSourceBadge';
import { EmptyState, Spinner } from './LoadingStates';

interface UnifiedReviewsListProps {
  reviews: UnifiedReview[];
  loading?: boolean;
  showManageControls?: boolean;
  onToggleDisplay?: (reviewId: string, selected: boolean) => void;
  onBulkToggle?: (reviewIds: string[], selected: boolean) => void;
  className?: string;
}

type SortOption = 'date-desc' | 'date-asc' | 'rating-desc' | 'rating-asc' | 'source';

export const UnifiedReviewsList: React.FC<UnifiedReviewsListProps> = ({
  reviews,
  loading = false,
  showManageControls = false,
  onToggleDisplay,
  onBulkToggle,
  className = ''
}) => {
  const [filters, setFilters] = useState<ReviewFilters>({
    sources: [],
    minRating: 1,
    maxRating: 5,
    dateRange: { start: null, end: null },
    showSelected: 'all',
    searchQuery: ''
  });
  
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedReviews, setSelectedReviews] = useState<Set<string>>(new Set());

  // Get unique sources from reviews
  const availableSources = useMemo(() => {
    const sources = new Set<ReviewSource>();
    reviews.forEach(review => sources.add(review.source));
    return Array.from(sources);
  }, [reviews]);

  // Filter and sort reviews
  const processedReviews = useMemo(() => {
    let filtered = reviews;

    // Apply filters
    if (filters.sources.length > 0) {
      filtered = filtered.filter(review => filters.sources.includes(review.source));
    }

    if (filters.minRating > 1 || filters.maxRating < 5) {
      filtered = filtered.filter(review => 
        review.rating >= filters.minRating && review.rating <= filters.maxRating
      );
    }

    if (filters.showSelected !== 'all') {
      filtered = filtered.filter(review => {
        if (filters.showSelected === 'selected') {
          return review.selectedForDisplay === true;
        } else {
          return review.selectedForDisplay === false;
        }
      });
    }

    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(review =>
        review.comment.toLowerCase().includes(query) ||
        review.guestName.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
        case 'date-asc':
          return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
        case 'rating-desc':
          return b.rating - a.rating;
        case 'rating-asc':
          return a.rating - b.rating;
        case 'source':
          return a.source.localeCompare(b.source);
        default:
          return 0;
      }
    });

    return sorted;
  }, [reviews, filters, sortBy]);

  // Statistics
  const statistics = useMemo(() => {
    const total = processedReviews.length;
    const selected = processedReviews.filter(r => r.selectedForDisplay).length;
    const averageRating = total > 0 
      ? processedReviews.reduce((sum, r) => sum + r.rating, 0) / total 
      : 0;
    
    const sourceDistribution = processedReviews.reduce((acc, review) => {
      acc[review.source] = (acc[review.source] || 0) + 1;
      return acc;
    }, {} as Record<ReviewSource, number>);

    return { total, selected, averageRating, sourceDistribution };
  }, [processedReviews]);

  // Handlers
  const handleSourceToggle = useCallback((source: ReviewSource) => {
    setFilters(prev => ({
      ...prev,
      sources: prev.sources.includes(source)
        ? prev.sources.filter(s => s !== source)
        : [...prev.sources, source]
    }));
  }, []);

  const handleSelectAll = useCallback(() => {
    const allIds = processedReviews.map(r => r.id);
    setSelectedReviews(new Set(allIds));
  }, [processedReviews]);

  const handleDeselectAll = useCallback(() => {
    setSelectedReviews(new Set());
  }, []);

  const handleBulkAction = useCallback((action: 'show' | 'hide') => {
    if (selectedReviews.size === 0 || !onBulkToggle) return;
    
    const reviewIds = Array.from(selectedReviews);
    onBulkToggle(reviewIds, action === 'show');
    setSelectedReviews(new Set());
  }, [selectedReviews, onBulkToggle]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <EmptyState
        title="No reviews found"
        message="There are no reviews to display for this property."
        icon={<Star className="w-8 h-8 text-gray-400" />}
      />
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header with stats and controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Reviews ({statistics.total})
          </h3>
          
          {statistics.total > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-yellow-400 fill-current" />
                <span>{statistics.averageRating.toFixed(1)} avg</span>
              </div>
              {showManageControls && (
                <span>• {statistics.selected} displayed</span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Sort dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="rating-desc">Highest rated</option>
            <option value="rating-asc">Lowest rated</option>
            <option value="source">By source</option>
          </select>

          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`
              px-3 py-2 border rounded-md text-sm font-medium transition-colors
              ${showFilters 
                ? 'bg-blue-50 border-blue-300 text-blue-700' 
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }
            `}
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Source distribution */}
      {availableSources.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {availableSources.map(source => (
            <div key={source} className="flex items-center gap-1">
              <ReviewSourceBadge source={source} size="sm" />
              <span className="text-sm text-gray-600">
                ({statistics.sourceDistribution[source] || 0})
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Filters panel */}
      {showFilters && (
        <div className="bg-gray-50 rounded-lg p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Source filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sources
              </label>
              <div className="space-y-2">
                {availableSources.map(source => (
                  <label key={source} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={filters.sources.includes(source)}
                      onChange={() => handleSourceToggle(source)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <ReviewSourceBadge source={source} size="sm" />
                  </label>
                ))}
              </div>
            </div>

            {/* Rating filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rating Range
              </label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={filters.minRating}
                    onChange={(e) => setFilters(prev => ({ 
                      ...prev, 
                      minRating: Number(e.target.value) 
                    }))}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                  <span className="text-sm text-gray-500">to</span>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={filters.maxRating}
                    onChange={(e) => setFilters(prev => ({ 
                      ...prev, 
                      maxRating: Number(e.target.value) 
                    }))}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Display status filter */}
            {showManageControls && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Display Status
                </label>
                <select
                  value={filters.showSelected}
                  onChange={(e) => setFilters(prev => ({ 
                    ...prev, 
                    showSelected: e.target.value as 'all' | 'selected' | 'unselected' 
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="all">All reviews</option>
                  <option value="selected">Displayed only</option>
                  <option value="unselected">Hidden only</option>
                </select>
              </div>
            )}

            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search reviews..."
                  value={filters.searchQuery}
                  onChange={(e) => setFilters(prev => ({ 
                    ...prev, 
                    searchQuery: e.target.value 
                  }))}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Clear filters */}
          <div className="flex justify-end">
            <button
              onClick={() => setFilters({
                sources: [],
                minRating: 1,
                maxRating: 5,
                dateRange: { start: null, end: null },
                showSelected: 'all',
                searchQuery: ''
              })}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Clear all filters
            </button>
          </div>
        </div>
      )}

      {/* Bulk actions */}
      {showManageControls && onBulkToggle && (
        <div className="flex items-center gap-4 p-3 bg-blue-50 rounded-lg">
          <div className="flex items-center gap-2">
            <button
              onClick={handleSelectAll}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Select all ({processedReviews.length})
            </button>
            <span className="text-gray-300">|</span>
            <button
              onClick={handleDeselectAll}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Deselect all
            </button>
          </div>
          
          {selectedReviews.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700">
                {selectedReviews.size} selected:
              </span>
              <button
                onClick={() => handleBulkAction('show')}
                className="px-3 py-1 bg-green-100 text-green-700 rounded text-sm font-medium hover:bg-green-200"
              >
                Show
              </button>
              <button
                onClick={() => handleBulkAction('hide')}
                className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm font-medium hover:bg-red-200"
              >
                Hide
              </button>
            </div>
          )}
        </div>
      )}

      {/* Reviews list */}
      {processedReviews.length === 0 ? (
        <EmptyState
          title="No matching reviews"
          message="Try adjusting your filters to see more reviews."
          icon={<Filter className="w-8 h-8 text-gray-400" />}
        />
      ) : (
        <div className="space-y-4">
          {processedReviews.map((review) => (
            <div key={review.id} className="relative">
              {showManageControls && (
                <input
                  type="checkbox"
                  checked={selectedReviews.has(review.id)}
                  onChange={(e) => {
                    const newSelected = new Set(selectedReviews);
                    if (e.target.checked) {
                      newSelected.add(review.id);
                    } else {
                      newSelected.delete(review.id);
                    }
                    setSelectedReviews(newSelected);
                  }}
                  className="absolute top-4 left-4 z-10 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              )}
              
              <UnifiedReviewCard
                review={review}
                variant="default"
                showManageControls={showManageControls}
                onToggleDisplay={onToggleDisplay}
                className={showManageControls ? 'ml-8' : ''}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UnifiedReviewsList;
