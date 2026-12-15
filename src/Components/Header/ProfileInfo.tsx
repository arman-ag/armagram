import { useDispatch, useSelector } from 'react-redux';
import { modalAction } from '../../redux/actions';
import './headerStyle.scss';
const ProfileInfo = () => {
  const profile = useSelector((state: any) => state.singleProfile.profile);
  const messages = useSelector((state: any) => state.message);
  const dispatch = useDispatch();
  const conversation = messages?.[profile.phone]?.message;
  const lastMessage = conversation && conversation.length > 0 ? conversation[conversation.length - 1] : undefined;
  const isTyping = lastMessage?.role
    ? lastMessage.role === 'USER'
    : Boolean(conversation?.length && conversation.length % 2 === 1);

  return (
    <div className="header-profile" key={profile.phone} onClick={() => dispatch(modalAction.open('profileMenu'))}>
      <img src={profile.profileImage} alt="profile " className="profile" />
      <div className="info">
        <h3>{profile?.name}</h3>
        {isTyping ? (
          <div className="typing-box">
            <div className="typing">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span className="typing-text">typing</span>
          </div>
        ) : (
          <span className="profile-status">online</span>
        )}
      </div>
    </div>
  );
};

export default ProfileInfo;
