# Social notification navigation research

Checked 2026-12-30. This is a focused UX comparison for the Disgoose friend-request notification entry point.

## Findings

- **Discogs** keeps notifications reachable from anywhere in the site: its help page places a bell at the right of the search bar. The bell shows the number of unread notifications, opens a notification feed, and the feed supports All, Read, and Unread filters plus “Mark all as read.” Discogs also places Settings in the menu beside the avatar. [Discogs: How Does The Discogs' Notification System Work?](https://support.discogs.com/hc/en-us/articles/28223709522573-How-Does-The-Discogs-Notification-System-Work) · [Discogs: Account settings](https://support.discogs.com/hc/en-us/articles/360007423833-How-Do-I-Change-My-Account-Settings)
- **Letterboxd** treats new followers as a notification type, alongside engagement and account alerts, and exposes notification preferences through Settings and its apps. This supports keeping social events in the site's notification system rather than making them reachable only from one page. Its public help documentation does not specify the exact web placement of its notification entry point, so no placement claim is made here. [Letterboxd: What notifications does Letterboxd send?](https://support.letterboxd.com/hc/en-us/articles/15178711776911-What-notifications-does-Letterboxd-send)
- **Discogs mobile Friends** keeps friend profiles and friends' public collection activity together under the Profile/Friends section, separate from the global notification feed. This is a useful distinction for Disgoose: notifications should announce pending requests; the Social page remains the place for friends and activity. [Discogs: Friends Feature On The iOS App](https://support.discogs.com/hc/en-us/articles/360057075252-Friends-Feature-On-The-iOS-App)

## Recommendation for Disgoose

Keep a small bell action visible on every page, immediately beside the account avatar/menu in the header. Show a compact orange unread-count badge on the bell, and repeat the count beside “Friend requests” inside the account menu as a secondary cue. On mobile, keep the same bell and avatar actions in the header's top row so people can reach requests without opening the menu; retain the account-menu row as a second route. The bell should open the existing friend-request panel, while Social continues to own the friends list and activity feed. This matches Discogs' global, count-bearing notification entry point and avoids making request alerts depend on the current page.
