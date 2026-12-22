if (new URLSearchParams(location.search).get("mode") === "rooms")
  void import("./rooms");
else void import("./main");
