(() => {
  const cssLibraries = [
    "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap",
    "https://unpkg.com/boxicons@2.1.4/css/boxicons.min.css"
  ];

  cssLibraries.forEach((href) => {
    $("<link>", {
      rel: "stylesheet",
      href
    }).appendTo("head");
  });
})();
