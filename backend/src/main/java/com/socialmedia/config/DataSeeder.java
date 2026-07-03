package com.socialmedia.config;

import com.socialmedia.entity.*;
import com.socialmedia.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Seeds demo data on an empty database: users alice/bob/carol, password "password123". */
@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner seed(UserRepository users, PostRepository posts, CommentRepository comments,
                                  PostLikeRepository likes, FriendshipRepository friendships,
                                  MessageRepository messages, PasswordEncoder encoder) {
        return args -> {
            if (users.count() > 0) return;

            User alice = user("alice", "Alice Martin", "alice@example.com",
                    "Coffee, code and long walks.", encoder);
            User bob = user("bob", "Bob Haddad", "bob@example.com",
                    "Full-stack developer. Football on weekends.", encoder);
            User carol = user("carol", "Carol Zahiri", "carol@example.com",
                    "Photographer & traveler.", encoder);
            users.save(alice); users.save(bob); users.save(carol);

            Friendship ab = new Friendship();
            ab.setRequester(alice); ab.setAddressee(bob); ab.setStatus(Friendship.Status.ACCEPTED);
            friendships.save(ab);
            Friendship ca = new Friendship();
            ca.setRequester(carol); ca.setAddressee(alice); // stays PENDING
            friendships.save(ca);

            Post p1 = post(alice, "Just set up my profile on this new social network. Hello world!");
            Post p2 = post(bob, "Weekend plan: refactor the side project, then football. Priorities.");
            Post p3 = post(carol, "Golden hour at the beach today. No filter needed.");
            posts.save(p1); posts.save(p2); posts.save(p3);

            Post share = new Post();
            share.setAuthor(alice);
            share.setContent("This is so true!");
            share.setSharedPost(p2);
            posts.save(share);

            like(likes, p1, bob);
            like(likes, p2, alice);

            Comment c1 = new Comment();
            c1.setPost(p1); c1.setAuthor(bob); c1.setContent("Welcome aboard, Alice!");
            comments.save(c1);

            msg(messages, alice, bob, "Hey Bob! Have you seen the new project?");
            msg(messages, bob, alice, "Not yet! Send me the link?");
            msg(messages, alice, bob, "Sure, check your email.");
        };
    }

    private static User user(String username, String fullName, String email, String bio, PasswordEncoder enc) {
        User u = new User();
        u.setUsername(username);
        u.setFullName(fullName);
        u.setEmail(email);
        u.setBio(bio);
        u.setPassword(enc.encode("password123"));
        return u;
    }

    private static Post post(User author, String content) {
        Post p = new Post();
        p.setAuthor(author);
        p.setContent(content);
        return p;
    }

    private static void like(PostLikeRepository repo, Post p, User u) {
        PostLike l = new PostLike();
        l.setPost(p); l.setUser(u);
        repo.save(l);
    }

    private static void msg(MessageRepository repo, User from, User to, String content) {
        Message m = new Message();
        m.setSender(from); m.setRecipient(to); m.setContent(content);
        repo.save(m);
    }
}
