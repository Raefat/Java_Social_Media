package com.socialmedia.service;

import com.socialmedia.dto.Dtos;
import com.socialmedia.entity.Friendship;
import com.socialmedia.entity.User;
import com.socialmedia.exception.ApiException;
import com.socialmedia.repository.FriendshipRepository;
import com.socialmedia.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FriendService {

    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;
    private final UserService userService;

    public FriendService(FriendshipRepository friendshipRepository, UserRepository userRepository,
                         UserService userService) {
        this.friendshipRepository = friendshipRepository;
        this.userRepository = userRepository;
        this.userService = userService;
    }

    @Transactional
    public void sendRequest(String username, Long addresseeId) {
        User me = userService.getByUsername(username);
        if (me.getId().equals(addresseeId)) {
            throw ApiException.badRequest("You cannot friend yourself");
        }
        User addressee = userService.getById(addresseeId);
        if (friendshipRepository.findBetween(me.getId(), addresseeId).isPresent()) {
            throw ApiException.badRequest("A friend request or friendship already exists");
        }
        Friendship f = new Friendship();
        f.setRequester(me);
        f.setAddressee(addressee);
        friendshipRepository.save(f);
    }

    @Transactional
    public void accept(String username, Long friendshipId) {
        User me = userService.getByUsername(username);
        Friendship f = friendshipRepository.findById(friendshipId)
                .orElseThrow(() -> ApiException.notFound("Friend request not found"));
        if (!f.getAddressee().getId().equals(me.getId())) {
            throw ApiException.forbidden("Only the addressee can accept a request");
        }
        f.setStatus(Friendship.Status.ACCEPTED);
        friendshipRepository.save(f);
    }

    /** Decline an incoming request, or cancel one you sent. */
    @Transactional
    public void decline(String username, Long friendshipId) {
        User me = userService.getByUsername(username);
        Friendship f = friendshipRepository.findById(friendshipId)
                .orElseThrow(() -> ApiException.notFound("Friend request not found"));
        boolean involved = f.getAddressee().getId().equals(me.getId())
                || f.getRequester().getId().equals(me.getId());
        if (!involved) throw ApiException.forbidden("Not your friend request");
        friendshipRepository.delete(f);
    }

    @Transactional
    public void unfriend(String username, Long otherUserId) {
        User me = userService.getByUsername(username);
        Friendship f = friendshipRepository.findBetween(me.getId(), otherUserId)
                .orElseThrow(() -> ApiException.notFound("Friendship not found"));
        friendshipRepository.delete(f);
    }

    @Transactional(readOnly = true)
    public List<Dtos.UserDto> friendsOf(Long userId) {
        return userRepository.findAllById(friendshipRepository.findFriendIds(userId)).stream()
                .map(UserService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Dtos.FriendRequestDto> pendingRequests(String username) {
        User me = userService.getByUsername(username);
        return friendshipRepository.findPendingIncoming(me.getId()).stream()
                .map(f -> new Dtos.FriendRequestDto(f.getId(), UserService.toDto(f.getRequester()), f.getCreatedAt()))
                .toList();
    }
}
