import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="footer">
    <div className="container footer-inner">
      <div>
        <strong style={{ color: '#fff' }}>CampusHire</strong> — Smart Campus Placement Management
        System
      </div>
      <div style={{ display: 'flex', gap: '1.25rem' }}>
        <Link to="/">Home</Link>
        <Link to="/about">About</Link>
        <Link to="/login">Login</Link>
        <Link to="/register">Register</Link>
      </div>
      <div>© {new Date().getFullYear()} CampusHire</div>
    </div>
  </footer>
);

export default Footer;
