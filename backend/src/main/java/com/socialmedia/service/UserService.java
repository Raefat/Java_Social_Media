package com.socialmedia.service;

import com.socialmedia.dto.Dtos;
import com.socialmedia.entity.Friendship;
import com.socialmedia.entity.User;
import com.socialmedia.exception.ApiException;
import com.socialmedia.repository.FriendshipRepository;
import com.socialmedia.repository.PostRepository;
import com.socialmedia.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final FriendshipRepository friendshipRepository;

    public UserService(UserRepository userRepository, PostRepository postRepository,
                       FriendshipRepository friendshipRepository) {
        this.userRepository = userRepository;
        this.postRepository = postRepository;
        this.friendshipRepository = friendshipRepository;
    }

    public static Dtos.UserDto toDto(User u) {
        return new Dtos.UserDto(u.getId(), u.getUsername(), u.getFullName(), u.getBio(), u.getAvatarUrl());
    }

    public User getByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.notFound("User not found: " + username));
    }

    public User getById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found: " + id));
    }

    public Dtos.UserDto me(String username) {
        return toDto(getByUsername(username));
    }

    public Dtos.ProfileDto getProfile(Long userId, String currentUsername) {
        User target = getById(userId);
        User current = getByUsername(currentUsername);
        String status;
        if (target.getId().equals(current.getId())) {
            status = "SELF";
        } else {
            status = friendshipRepository.findBetween(current.getId(), target.getId())
                    .map(f -> {
                        if (f.getStatus() == Friendship.Status.ACCEPTED) return "FRIENDS";
                        return f.getRequester().getId().equals(current.getId()) ? "PENDING_SENT" : "PENDING_RECEIVED";
                    })
                    .orElse("NONE");
        }
        long postCount = postRepository.countByAuthorId(userId);
        long friendCount = friendshipRepository.findFriendIds(userId).size();
        return new Dtos.ProfileDto(toDto(target), postCount, friendCount, status);
    }

    public List<Dtos.UserDto> search(String query, String currentUsername) {
        if (query == null || query.isBlank()) return List.of();
        return userRepository
                .findTop10ByUsernameContainingIgnoreCaseOrFullNameContainingIgnoreCase(query.trim(), query.trim())
                .stream()
                .filter(u -> !u.getUsername().equals(currentUsername))
                .map(UserService::toDto)
                .toList();
    }

    public Dtos.UserDto updateProfile(String username, Dtos.UpdateProfileRequest req) {
        User user = getByUsername(username);
        user.setFullName(req.fullName());
        user.setBio(req.bio());
        user.setAvatarUrl(req.avatarUrl());
        return toDto(userRepository.save(user));
    }
}
