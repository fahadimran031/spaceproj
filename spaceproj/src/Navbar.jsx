import { useSpring, animated } from '@react-spring/web';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Navbar() {
  const [visible, setVisible] = useState(false);
  // const [hoverUser, setHoverUser] = useState(false);
  const [hoverChat, setHoverChat] = useState(false);
  const [hoverContest, setHoverContest] = useState(false); // ✅ new state
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  const styles = useSpring({
    transform: visible ? 'translateY(0%)' : 'translateY(-100%)',
    opacity: visible ? 1 : 0,
    config: { tension: 100, friction: 20 }
  });

  return (
    <animated.nav className="navbar" style={styles}>
      {/* Logo + Text on Left */}
      <div
        className="navbar-logo-wrapper"
        onClick={() => navigate('/')}
        style={{ cursor: 'pointer' }}
      >
        <img src="/astronaut.png" alt="Cosmex Logo" className="navbar-logo-img" />
        <span className="navbar-logo-text">Cosmex</span>
      </div>

      {/* Icons on Right */}
      <div className="navbar-icons">
        {/* Chat */}
        <div
          className="navbar-chat-icon"
          onMouseEnter={() => setHoverChat(true)}
          onMouseLeave={() => setHoverChat(false)}
          onClick={() => navigate('/chat')}
          style={{ position: 'relative', cursor: 'pointer' }}
        >
          <img src="/chat11.png" alt="Chat" style={{ width: 24, height: 24 }} />
          {hoverChat && <span className="navbar-chat-tooltip">Chat with us</span>}
        </div>

        {/* Contest ✅ new button */}
        <div
          className="navbar-contest-icon"
          onMouseEnter={() => setHoverContest(true)}
          onMouseLeave={() => setHoverContest(false)}
          onClick={() => navigate('/contest')}
          style={{ position: 'relative', cursor: 'pointer' }}
        >
          <img src="/trophy.png" alt="Contest" style={{ width: 24, height: 24 }} />
          {hoverContest && <span className="navbar-contest-tooltip">Contest</span>}
        </div>

        {/* User */}
        {/* <div
          className="navbar-user-icon"
          onMouseEnter={() => setHoverUser(true)}
          onMouseLeave={() => setHoverUser(false)}
          onClick={() => navigate('/login-signup')}
          style={{ cursor: 'pointer' }}
        >
          <img src="/user1.png" alt="User" style={{ width: 24, height: 24 }} />
          {hoverUser && <span className="navbar-signin-tooltip">Sign In</span>}
        </div> */}
      </div>
    </animated.nav>
  );
}
