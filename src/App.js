import React, { useState } from 'react';

function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="App">
      <header className="App-header">
        <h1>Simple React App</h1>
        <p>Deployed with GitHub Actions to EC2</p>
        <div className="counter">
          <button onClick={() => setCount(count - 1)}>-</button>
          <span className="count">{count}</span>
          <button onClick={() => setCount(count + 1)}>+</button>
        </div>
        <button className="reset" onClick={() => setCount(0)}>Reset</button>
      </header>
    </div>
  );
}

export default App;
