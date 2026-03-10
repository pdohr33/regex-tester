// AdSense initialization for RegexPoint
(function() {
  try {
    var ads = document.querySelectorAll('.adsbygoogle');
    for (var i = 0; i < ads.length; i++) {
      (adsbygoogle = window.adsbygoogle || []).push({});
    }
  } catch(e) {
    // AdSense not loaded - graceful degradation
  }
})();
