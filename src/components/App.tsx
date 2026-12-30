import "../App.css";

import { BrowserRouter, Route, Routes } from "react-router-dom";
import { GameRoom } from "./gameplay/GameRoom";
import { CenteredColumn } from "./common/LayoutElements";
import { CommonFooter } from "./common/CommonFooter";
import { LandingPage } from "./common/LandingPage";

const style: React.CSSProperties = {
  maxWidth: 500,
  margin: 4,
  padding: 4,
  border: "1px solid black",
};

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

function App() {
  return (
    <CenteredColumn>
      <div style={style}>
        <BrowserRouter basename={basename}>
          <Routes>
            <Route path="/:roomId" element={<GameRoom />} />
            <Route path="/" element={<LandingPage />} />
          </Routes>
          <CommonFooter />
        </BrowserRouter>
      </div>
    </CenteredColumn>
  );
}

export default App;
