
import { RouterProvider } from "react-router-dom";
import { router } from "./app.routes";
import { AuthProvider } from "./features/auth/auth.context";

import ServerWake from "./ServerWake";


function App() {
  return (
    <AuthProvider>
      <ServerWake />
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;
