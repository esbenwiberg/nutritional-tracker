import React, { useState } from 'react';
import type { Activity, ActivityType, ActivityIntensity, CreateActivityRequest } from '../../types';
import { logActivity, deleteActivity } from '../../services/api';
import './ActivityLog.css';

interface ActivityLogProps {
  activities: Activity[];
  onActivityAdded: (activity: Activity) => void;
  onActivityDeleted: (activityId: string) => void;
}

const ACTIVITY_TYPES: { value: ActivityType; label: string; icon: string }[] = [
  { value: 'walking', label: 'Walking', icon: '🚶' },
  { value: 'running', label: 'Running', icon: '🏃' },
  { value: 'cycling', label: 'Cycling', icon: '🚴' },
  { value: 'gym', label: 'Gym', icon: '🏋️' },
  { value: 'swimming', label: 'Swimming', icon: '🏊' },
  { value: 'other', label: 'Other', icon: '⚡' },
];

const INTENSITY_OPTIONS: { value: ActivityIntensity; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'intense', label: 'Intense' },
];

export const ActivityLog: React.FC<ActivityLogProps> = ({
  activities,
  onActivityAdded,
  onActivityDeleted,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateActivityRequest>({
    date: new Date().toISOString().split('T')[0],
    type: 'walking',
    duration: 30,
    intensity: 'moderate',
    notes: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const activity = await logActivity({
        ...formData,
        date: new Date(formData.date).toISOString(),
      });
      onActivityAdded(activity);
      setIsFormOpen(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        type: 'walking',
        duration: 30,
        intensity: 'moderate',
        notes: '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log activity');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (activityId: string) => {
    if (!confirm('Are you sure you want to delete this activity?')) return;

    try {
      await deleteActivity(activityId);
      onActivityDeleted(activityId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete activity');
    }
  };

  const getActivityIcon = (type: ActivityType): string => {
    return ACTIVITY_TYPES.find((t) => t.value === type)?.icon || '⚡';
  };

  const formatDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <div className="activity-log">
      <div className="activity-header">
        <h3>Activity Log</h3>
        <button
          className="add-activity-btn"
          onClick={() => setIsFormOpen(!isFormOpen)}
        >
          {isFormOpen ? 'Cancel' : '+ Log Activity'}
        </button>
      </div>

      {error && <div className="activity-error">{error}</div>}

      {isFormOpen && (
        <form className="activity-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="activity-date">Date</label>
              <input
                type="date"
                id="activity-date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="activity-type">Activity Type</label>
              <select
                id="activity-type"
                value={formData.type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    type: e.target.value as ActivityType,
                  })
                }
                required
              >
                {ACTIVITY_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.icon} {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="activity-duration">Duration (minutes)</label>
              <input
                type="number"
                id="activity-duration"
                min="1"
                max="480"
                value={formData.duration}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    duration: parseInt(e.target.value) || 0,
                  })
                }
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="activity-intensity">Intensity</label>
              <select
                id="activity-intensity"
                value={formData.intensity}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    intensity: e.target.value as ActivityIntensity,
                  })
                }
                required
              >
                {INTENSITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="activity-notes">Notes (optional)</label>
            <input
              type="text"
              id="activity-notes"
              placeholder="e.g., Morning jog in the park"
              value={formData.notes || ''}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </div>

          <button
            type="submit"
            className="submit-activity-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : 'Save Activity'}
          </button>
        </form>
      )}

      <div className="activity-list">
        {activities.length === 0 ? (
          <div className="no-activities">
            No activities logged yet. Start tracking your exercise!
          </div>
        ) : (
          activities.map((activity) => (
            <div key={activity._id} className="activity-item">
              <span className="activity-icon">
                {getActivityIcon(activity.type)}
              </span>
              <div className="activity-details">
                <span className="activity-type">
                  {ACTIVITY_TYPES.find((t) => t.value === activity.type)?.label}
                </span>
                <span className="activity-meta">
                  {formatDuration(activity.duration)} • {activity.intensity}
                </span>
                {activity.notes && (
                  <span className="activity-notes">{activity.notes}</span>
                )}
              </div>
              <div className="activity-date">
                {new Date(activity.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
              <button
                className="delete-activity-btn"
                onClick={() => handleDelete(activity._id)}
                title="Delete activity"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ActivityLog;
