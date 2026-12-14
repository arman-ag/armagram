// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck

import { useEffect, useRef, useState } from 'react';
import { IoIosArrowDown } from 'react-icons/io';
import { useSelector } from 'react-redux';
import Swal from 'sweetalert2';
import 'sweetalert2/src/sweetalert2.scss';
import ChatSection from '../Components/ChatSection';
import Contacts from '../Components/Contacts';
import Header from '../Components/Header';
import Login from '../Components/Login';
import Menu from '../Components/Menu';
import Modal from '../Components/Modal';
import ProfileMenu from '../Components/ProfileMenu';
import { sendService } from '../services';
import './app.scss';
const App: React.FC = () => {
  const messageContainer = useRef(null);
  const status = useSelector((state: any) => state.modal.status);
  const err = useSelector((state: any) => state.message);
  const messages = useSelector((state: any) => state.message);
  const historyLoaded = useSelector((state: any) => state.message.historyLoaded);
  const [visible, setVisible] = useState(false);
  const [authenticated, setAuthenticated] = useState(sendService.isAuthenticated());

  const toggleVisible = () => {
    const scrolled = messageContainer.current.scrollTop;
    if (scrolled > 0) {
      setVisible(false);
    } else if (scrolled <= 0) {
      setVisible(true);
    }
  };

  const scrollToBottom = () => {
    messageContainer.current?.scrollTo({
      top: messageContainer.current.scrollHeight,
      behavior: 'smooth'
    });
  };

  const swalWindow = () => {
    switch (messages.errStatus) {
      case 'networkError':
        return {
          title: 'Error!',
          text: err.message,
          icon: 'error',
          confirmButtonText: 'ok'
        };
    }
  };

  err?.openModal && Swal.fire(swalWindow()).then((res) => res?.value && window.location.reload());

  useEffect(() => {
    if (messageContainer.current == null) {
      return;
    }
    scrollToBottom();
  }, [messages]);
  useEffect(() => {
    if (messageContainer.current == null) {
      return;
    }
    messageContainer.current.addEventListener('scroll', toggleVisible);
  });
  useEffect(() => {
    const handleUnauthorized = () => setAuthenticated(false);
    window.addEventListener('armagaram:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('armagaram:unauthorized', handleUnauthorized);
  }, []);
  if (!authenticated) {
    return <Login onAuthenticated={() => setAuthenticated(true)} />;
  }
  return (
    <div className="container" ref={messageContainer}>
      <Header />
      <Menu />
      <ChatSection>
        <button
          onClick={scrollToBottom}
          style={{ display: visible ? 'inline' : 'none' }}
          className="scroll-button">
          <IoIosArrowDown size="25" />
        </button>
      </ChatSection>
      {status?.open && status?.element === 'profileMenu' && (
        <Modal>
          <ProfileMenu />
        </Modal>
      )}
      {status?.open && status?.element !== 'profileMenu' && historyLoaded && (
        <Modal>
          <Contacts />
        </Modal>
      )}
    </div>
  );
};
export default App;
