# Last Delivery

![Last Delivery animated preview](last-delivery.gif)

[Watch the 10-second MP4](last-delivery.mp4) · [Open the storyboard](last-delivery.json)

A courier loses a parcel, follows it down a rooftop ramp, catches it, and makes the drop before closing.

| Time | Location | Action |
| --- | --- | --- |
| 0–2.5s | Parcel shop | A close-up shows the parcel tipping out of reach. The camera pulls back to reveal where it is headed. |
| 2.5–6.5s | Rooftop | The courier chases the box down the ramp and gets a hand on it. The caption changes to **GOT IT!** at 6.2s while the rooftop shot is still playing. |
| 6.5–10s | Delivery door | The courier brings the parcel up to the lit hatch. |

![Three scene frames with shot time ranges](last-delivery-shots-01.png)

The soundtrack uses original Foley generated with Sound and is stored as a timed audio cue in the storyboard. The GIF is silent.

The storyboard keeps Sol's outfit across cuts, changes the illustrated background for each location, blends the rooftop run into a reach, and animates the parcel as a separate layer. To rebuild the supplied art and preview from the repository root:

```sh
node films/delivery/art.mjs
node story-preview.mjs films/delivery/last-delivery.json
```
