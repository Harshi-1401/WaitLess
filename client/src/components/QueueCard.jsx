export default function QueueCard() {
  return (
    <div className="queue-card" aria-label="Example queue status">
      <div className="queue-card-top">
        <div className="place-icon" aria-hidden="true">✳</div>
        <span className="live-label"><span className="live-dot" /> LIVE QUEUE</span>
      </div>
      <p className="queue-eyebrow">YOUR PLACE AT</p>
      <h2>Goodday<br />Coffee Co.</h2>
      <div className="queue-divider" />
      <div className="queue-stats">
        <div><span className="stat-label">YOU’RE</span><strong>#04</strong><span className="stat-caption">in line</span></div>
        <div><span className="stat-label">EST. WAIT</span><strong>~8<span className="minutes">min</span></strong><span className="stat-caption">grab a little moment</span></div>
      </div>
      <div className="queue-progress" aria-hidden="true"><span /></div>
      <p className="queue-note"><span aria-hidden="true">✦</span> We’ll let you know when it’s your turn.</p>
    </div>
  );
}
