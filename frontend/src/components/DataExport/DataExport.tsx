import React, { useState } from 'react';
import { getMeals } from '../../services/api';
import { downloadMealsAsCSV, downloadMealsAsJSON } from '../../utils/export';
import './DataExport.css';

interface DataExportProps {
  className?: string;
}

export const DataExport: React.FC<DataExportProps> = ({ className }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0], // 30 days ago
    endDate: new Date().toISOString().split('T')[0], // Today
  });

  const handleExport = async (format: 'csv' | 'json') => {
    setIsExporting(true);
    setError(null);

    try {
      const startDate = new Date(dateRange.startDate);
      startDate.setHours(0, 0, 0, 0);

      const endDate = new Date(dateRange.endDate);
      endDate.setHours(23, 59, 59, 999);

      const meals = await getMeals(startDate.toISOString(), endDate.toISOString());

      if (meals.length === 0) {
        setError('No meals found in the selected date range');
        return;
      }

      if (format === 'csv') {
        downloadMealsAsCSV(meals);
      } else {
        downloadMealsAsJSON(meals);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className={`data-export ${className || ''}`}>
      <h3 className="export-title">Export Your Data</h3>
      <p className="export-description">
        Download your nutrition data for the selected date range.
      </p>

      {error && <div className="export-error">{error}</div>}

      <div className="export-date-range">
        <div className="date-input-group">
          <label htmlFor="export-start-date">From</label>
          <input
            type="date"
            id="export-start-date"
            value={dateRange.startDate}
            onChange={(e) =>
              setDateRange({ ...dateRange, startDate: e.target.value })
            }
          />
        </div>
        <div className="date-input-group">
          <label htmlFor="export-end-date">To</label>
          <input
            type="date"
            id="export-end-date"
            value={dateRange.endDate}
            onChange={(e) =>
              setDateRange({ ...dateRange, endDate: e.target.value })
            }
          />
        </div>
      </div>

      <div className="export-buttons">
        <button
          className="export-btn export-csv"
          onClick={() => handleExport('csv')}
          disabled={isExporting}
        >
          {isExporting ? 'Exporting...' : '📊 Export as CSV'}
        </button>
        <button
          className="export-btn export-json"
          onClick={() => handleExport('json')}
          disabled={isExporting}
        >
          {isExporting ? 'Exporting...' : '📄 Export as JSON'}
        </button>
      </div>

      <div className="export-info">
        <p>
          <strong>CSV format:</strong> Best for spreadsheet applications like
          Excel or Google Sheets.
        </p>
        <p>
          <strong>JSON format:</strong> Best for data analysis tools or
          importing into other applications.
        </p>
      </div>
    </div>
  );
};

export default DataExport;
