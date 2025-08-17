import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

interface ReviewChartsProps {
  statistics: {
    totalReviews: number;
    averageRating: number;
    categoryAverages?: { [category: string]: number };
    ratingDistribution?: { [rating: number]: number };
    selectedForDisplay?: number;
  };
  reviews?: any[];
}

export const ReviewCharts: React.FC<ReviewChartsProps> = ({ statistics, reviews = [] }) => {
  // Rating Distribution Chart Data
  const ratingDistributionData = {
    labels: ['1 Star', '2 Stars', '3 Stars', '4 Stars', '5 Stars'],
    datasets: [
      {
        label: 'Number of Reviews',
        data: [
          statistics.ratingDistribution?.[1] || 0,
          statistics.ratingDistribution?.[2] || 0,
          statistics.ratingDistribution?.[3] || 0,
          statistics.ratingDistribution?.[4] || 0,
          statistics.ratingDistribution?.[5] || 0,
        ],
        backgroundColor: [
          'rgba(239, 68, 68, 0.8)',   // Red for 1 star
          'rgba(245, 158, 11, 0.8)',  // Orange for 2 stars
          'rgba(251, 191, 36, 0.8)',  // Yellow for 3 stars
          'rgba(34, 197, 94, 0.8)',   // Green for 4 stars
          'rgba(16, 185, 129, 0.8)',  // Emerald for 5 stars
        ],
        borderColor: [
          'rgba(239, 68, 68, 1)',
          'rgba(245, 158, 11, 1)',
          'rgba(251, 191, 36, 1)',
          'rgba(34, 197, 94, 1)',
          'rgba(16, 185, 129, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  // Category Averages Chart Data
  const categoryData = statistics.categoryAverages ? {
    labels: Object.keys(statistics.categoryAverages).map(cat => 
      cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
    ),
    datasets: [
      {
        label: 'Average Rating',
        data: Object.values(statistics.categoryAverages),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
      },
    ],
  } : null;

  // Publication Status Chart Data
  const publicationData = {
    labels: ['Published', 'Hidden'],
    datasets: [
      {
        data: [
          statistics.selectedForDisplay || 0,
          statistics.totalReviews - (statistics.selectedForDisplay || 0),
        ],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',   // Green for published
          'rgba(156, 163, 175, 0.8)', // Gray for hidden
        ],
        borderColor: [
          'rgba(34, 197, 94, 1)',
          'rgba(156, 163, 175, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  // Reviews Trend (if we have date data)
  const trendData = React.useMemo(() => {
    if (!reviews.length) return null;

    // Group reviews by month
    const monthlyReviews: { [key: string]: number } = {};
    const monthlyRatings: { [key: string]: number[] } = {};

    reviews.forEach(review => {
      const date = new Date(review.submittedAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      monthlyReviews[monthKey] = (monthlyReviews[monthKey] || 0) + 1;
      if (!monthlyRatings[monthKey]) monthlyRatings[monthKey] = [];
      if (review.rating) monthlyRatings[monthKey].push(review.rating);
    });

    const sortedMonths = Object.keys(monthlyReviews).sort();
    const last6Months = sortedMonths.slice(-6);

    return {
      labels: last6Months.map(month => {
        const [year, monthNum] = month.split('-');
        const date = new Date(parseInt(year), parseInt(monthNum) - 1);
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      }),
      datasets: [
        {
          label: 'Review Count',
          data: last6Months.map(month => monthlyReviews[month] || 0),
          borderColor: 'rgba(59, 130, 246, 1)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          yAxisID: 'y',
        },
        {
          label: 'Average Rating',
          data: last6Months.map(month => {
            const ratings = monthlyRatings[month] || [];
            return ratings.length > 0 
              ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
              : 0;
          }),
          borderColor: 'rgba(34, 197, 94, 1)',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          tension: 0.4,
          yAxisID: 'y1',
        },
      ],
    };
  }, [reviews]);

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 5,
      },
    },
  };

  const trendOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        beginAtZero: true,
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        beginAtZero: true,
        max: 5,
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Rating Distribution */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Rating Distribution</h3>
        <div className="h-64">
          <Bar data={ratingDistributionData} options={chartOptions} />
        </div>
      </div>

      {/* Publication Status */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Publication Status</h3>
        <div className="h-64">
          <Doughnut 
            data={publicationData} 
            options={{
              responsive: true,
              plugins: {
                legend: {
                  position: 'bottom',
                },
              },
            }}
          />
        </div>
      </div>

      {/* Category Averages */}
      {categoryData && (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Ratings</h3>
          <div className="h-64">
            <Bar data={categoryData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Reviews Trend */}
      {trendData && (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Reviews Trend</h3>
          <div className="h-64">
            <Line data={trendData} options={trendOptions} />
          </div>
        </div>
      )}
    </div>
  );
};
