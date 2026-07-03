package com.socialmedia.controller;

import com.socialmedia.dto.Dtos;
import com.socialmedia.service.FriendService;
import com.socialmedia.service.UserService;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;
    private final UserService userService;

    public FriendController(FriendService friendService, UserService userService) {
        this.friendService = friendService;
        this.userService = userService;
    }

    @GetMapping
    public List<Dtos.UserDto> myFriends(Principal principal) {
        return friendService.friendsOf(userService.getByUsername(principal.getName()).getId());
    }

    @GetMapping("/user/{userId}")
    public List<Dtos.UserDto> friendsOf(@PathVariable Long userId) {
        return friendService.friendsOf(userId);
    }

    @GetMapping("/requests")
    public List<Dtos.FriendRequestDto> pendingRequests(Principal principal) {
        return friendService.pendingRequests(principal.getName());
    }

    @PostMapping("/request/{userId}")
    public void sendRequest(@PathVariable Long userId, Principal principal) {
        friendService.sendRequest(principal.getName(), userId);
    }

    @PostMapping("/accept/{friendshipId}")
    public void accept(@PathVariable Long friendshipId, Principal principal) {
        friendService.accept(principal.getName(), friendshipId);
    }

    @DeleteMapping("/decline/{friendshipId}")
    public void decline(@PathVariable Long friendshipId, Principal principal) {
        friendService.decline(principal.getName(), friendshipId);
    }

    @DeleteMapping("/{userId}")
    public void unfriend(@PathVariable Long userId, Principal principal) {
        friendService.unfriend(principal.getName(), userId);
    }
}
