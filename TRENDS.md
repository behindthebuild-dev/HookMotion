# Animation and Shorts research

Snapshot taken 28 December 2026. Public view counts are indexed snapshots. The reports below cover different audiences, definitions and time windows.

| Signal | What YouTube documented | How to apply it in HookMotion |
| --- | --- | --- |
| Short serialized stories | Microdrama videos reached over 6.5 billion views in the first half of 2026. YouTube describes GOKKO CLUB using a quickly established conflict and vertical framing. [Microdrama report](https://blog.youtube/culture-and-trends/the-evolution-of-web-series-on-youtube-microdramas/) | Start with a visible problem. In [Last Delivery](films/delivery/last-delivery.md), the parcel slips away before the rooftop chase. Reuse the courier and wardrobe for another episode with a different problem. |
| Recurring original characters | In YouTube's 2026 animation report, 61% of surveyed animation fans aged 14–24 said they liked independent YouTube animated series at least as much as studio series. [Animation report](https://blog.youtube/culture-and-trends/independent-animation-trends-report/) | Keep a recognizable silhouette or outfit across settings. The [character lineup](cast.png) shows three rigs and the [wardrobe example](character.example.json) shows how to customize one. |
| Motion designed to be repeated | YouTube Japan's December recap describes dance videos growing from an animated exercise routine. Its Shorts chart ranks tracks by the number of Japanese Shorts uploads using them. That measures reuse. [Japan 2026 recap](https://blog.youtube/intl/ja-jp/news-and-events/japan-eoy-2026/) | Try an original movement that a viewer can understand right away. [Gravity Loop](gravity.mp4) returns to the same framing and opening caption. [See the end-to-start cut](previews/gravity-seam.gif). |

The December Alan Becker and Chikn Nuggit examples on the main page illustrate different premises. Their view counts include differences in audience size, promotion, format, and publication date. Use them to form hypotheses. Compare your own variants to evaluate the opening line or loop.

## Verify the next short

- For a caption test, change only the opening line. Use `hook-variants.mjs` to preserve the cuts and audio. Compare **Stayed to watch** and the retention curve at the first visible payoff. Record the traffic source, date range and engaged views alongside percentages. [YouTube content performance](https://support.google.com/youtube/answer/12220281)
- For a loop, watch through the cut twice. Check that the pose and text join without a jump. In the default Gravity Loop export, the mean absolute RGB difference between the first and last decoded frames in the title area was 0.39 on a 0–255 scale after downsampling. That checks the visual seam. Viewer replay and retention still need audience data.
