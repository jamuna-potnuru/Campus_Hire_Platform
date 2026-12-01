const Loader = ({ text = 'Loading...' }) => (
  <div className="loader-wrap" role="status" aria-live="polite">
    <div className="spinner" />
    <span>{text}</span>
  </div>
);

export default Loader;
