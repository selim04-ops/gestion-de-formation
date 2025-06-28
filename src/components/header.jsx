import React, { useRef } from "react";

export const Header = (props) => {
  const videoContainerRef = useRef(null);

  const scrollToVideoBottom = () => {
    if (videoContainerRef.current) {
      const videoContainer = videoContainerRef.current;
      const videoBottomPosition = videoContainer.offsetTop + videoContainer.offsetHeight;
      
      window.scrollTo({
        top: videoBottomPosition,
        behavior: 'smooth'
      });
    }
  };

  return (
    <header id="header">
      <div className="intro">
        {/* Video container with ref */}
        <div className="video-background" ref={videoContainerRef}>
          <iframe
            src={props.data?.videoUrl}
            title="YouTube Video"
            allow={props.data?.allow}
            allowFullScreen
            style={{ border: "none" }}
          ></iframe>
        </div>

        <div className="container">
          <div className="row">
            <div className="col-md-8 col-md-offset-2 intro-text">
              <h1>
                {props.data ? props.data.title : "Loading"}
                <span></span>
              </h1>
              <p>{props.data ? props.data.paragraph : "Loading"}</p>
              {/* Updated button with onClick handler */}
              <button
                onClick={scrollToVideoBottom}
                className="btn btn-custom btn-lg"
              >
                Learn More
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};