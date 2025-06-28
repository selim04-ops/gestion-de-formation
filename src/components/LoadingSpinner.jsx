import React from "react";
import { Spin } from "antd";

export const LoadingSpinner = () => {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
      }}
    >
      <Spin size="large" tip="Loading..." >
      <div />
      </Spin>
    </div>
  );
};