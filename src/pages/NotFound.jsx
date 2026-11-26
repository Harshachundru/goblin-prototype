import { Link } from 'react-router-dom';

export default function NotFound({ what }) {
  return (
    <div className="notice">
      That {what} was not found. It may have been renamed, or opened from a local file in an earlier
      session. <Link to="/">Back to overview</Link>
    </div>
  );
}
