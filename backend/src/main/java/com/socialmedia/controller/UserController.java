package com.socialmedia.controller;

import com.socialmedia.dto.Dtos;
import com.socialmedia.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public Dtos.UserDto me(Principal principal) {
        return userService.me(principal.getName());
    }

    @PutMapping("/me")
    public Dtos.UserDto updateMe(@Valid @RequestBody Dtos.UpdateProfileRequest req, Principal principal) {
        return userService.updateProfile(principal.getName(), req);
    }

    @GetMapping("/search")
    public List<Dtos.UserDto> search(@RequestParam("q") String query, Principal principal) {
        return userService.search(query, principal.getName());
    }

    @GetMapping("/{id}")
    public Dtos.ProfileDto profile(@PathVariable Long id, Principal principal) {
        return userService.getProfile(id, principal.getName());
    }
}
