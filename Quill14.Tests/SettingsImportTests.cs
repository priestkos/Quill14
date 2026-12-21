using Newtonsoft.Json;
using Xunit;

namespace Dalamud.Configuration
{
    /// <summary>Stand-in for Dalamud's interface, so Configuration.cs compiles without Dalamud.</summary>
    public interface IPluginConfiguration
    {
        int Version { get; set; }
    }
}

namespace Quill14.Tests
{
    /// <summary>Settings import when Quill14 left KosHome: the file KosHome's Quill14 app saved, and the first standalone
    /// Quill14's, both load into this plugin's types; anything else in a "$type" is refused. Synthetic values with the
    /// real "$type" layout of each file.</summary>
    public class SettingsImportTests
    {
        private const string KosHomeFile = """
            {
              "$type": "KosHome.Apps.Quill14.Configuration, KosHome",
              "Version": 1,
              "Markers": [ { "$type": "KosHome.Apps.Quill14.MarkerPair, KosHome", "Name": "Speech", "Open": "\"", "Close": "\"", "Ooc": false } ],
              "Templates": [ { "$type": "KosHome.Apps.Quill14.Template, KosHome", "Name": "Greet", "Tags": "hello", "Body": "Hi {name}", "Pinned": true, "Uses": 4 } ],
              "Drafts": [ { "$type": "KosHome.Apps.Quill14.Draft, KosHome", "Name": "Scene 9", "Text": "Once upon a time", "Channel": 1 } ],
              "RpNames": { "$type": "System.Collections.Generic.Dictionary`2[[System.UInt64, System.Private.CoreLib],[System.String, System.Private.CoreLib]], System.Private.CoreLib", "42": "Wol" },
              "PerCharacter": { "$type": "System.Collections.Generic.Dictionary`2[[System.UInt64, System.Private.CoreLib],[KosHome.Apps.Quill14.CharacterDefaults, KosHome]], System.Private.CoreLib",
                                "42": { "$type": "KosHome.Apps.Quill14.CharacterDefaults, KosHome", "Continuation": "(more)", "WrapOoc": true } }
            }
            """;

        private static string OldStandalone => KosHomeFile.Replace("KosHome.Apps.Quill14.", "Quill14.").Replace(", KosHome\"", ", Quill14\"").Replace(", KosHome]", ", Quill14]");

        [Fact]
        public void KosHomeAppSettingsLoad()
        {
            var c = SettingsJson.Deserialize<Configuration>(KosHomeFile)!;
            Assert.Equal("Speech", Assert.Single(c.Markers).Name);
            var t = Assert.Single(c.Templates);
            Assert.Equal(("Greet", "Hi {name}", true, 4), (t.Name, t.Body, t.Pinned, t.Uses));
            Assert.Equal("Once upon a time", Assert.Single(c.Drafts).Text);
            Assert.Equal("Wol", c.RpNames[42]);
            Assert.Equal(("(more)", true), (c.PerCharacter[42].Continuation, c.PerCharacter[42].WrapOoc)); // generic argument mapped too
        }

        [Fact]
        public void FirstStandaloneSettingsLoad()
        {
            Assert.Contains("\"Quill14.Template, Quill14\"", OldStandalone); // control: really the old names
            var c = SettingsJson.Deserialize<Configuration>(OldStandalone)!;
            Assert.Equal("Greet", Assert.Single(c.Templates).Name);
            Assert.Equal("Wol", c.RpNames[42]);
        }

        [Fact]
        public void SavedSettingsCarryNoKosHomeNameAndReadBack()
        {
            var json = SettingsJson.Serialize(SettingsJson.Deserialize<Configuration>(KosHomeFile)!);
            Assert.DoesNotContain("KosHome", json);
            Assert.Contains("\"Quill14.Template, ", json);
            Assert.Equal("Greet", Assert.Single(SettingsJson.Deserialize<Configuration>(json)!.Templates).Name);
        }

        [Theory]
        [InlineData("KosHome.KosHomePlugin, KosHome")]                 // KosHome's own types are not settings of ours
        [InlineData("KosHome.Apps.VenueLedger.Configuration, KosHome")] // another app's
        [InlineData("Quill14.Draft, SomethingElse")]                     // our name, foreign assembly
        [InlineData("System.IO.FileInfo, System.Private.CoreLib")]       // CoreLib outside the allowed namespaces
        public void UnexpectedTypeNamesAreRefused(string type)
        {
            Assert.Contains("\"KosHome.Apps.Quill14.Draft, KosHome\"", KosHomeFile); // control: the name being swapped is there
            var json = KosHomeFile.Replace("\"KosHome.Apps.Quill14.Draft, KosHome\"", JsonConvert.ToString(type));
            Assert.Throws<JsonSerializationException>(() => SettingsJson.Deserialize<Configuration>(json));
        }

        // ---- Per-character settings (added after KosHome v1.0.0.5): older files must load and behave as before ----
        // Moved here from KosHome's host tests with the app (2026-12-21).

        // Saved by KosHome before PerCharacter/StepEcho existed (KosHome type names, no new fields).
        private const string KosHomeBeforePerCharacter = """
            {
              "$type": "KosHome.Apps.Quill14.Configuration, KosHome",
              "Version": 1,
              "Drafts": [ { "$type": "KosHome.Apps.Quill14.Draft, KosHome", "Name": "Scene 2", "Text": "Hello", "Channel": 0 } ],
              "Continuation": " (more)",
              "SpacingMs": 3000
            }
            """;

        // The first standalone's shape before PerCharacter (its own type names, no Continuation saved).
        private const string StandaloneBeforePerCharacter = """
            {
              "$type": "Quill14.Configuration, Quill14",
              "Version": 1,
              "Drafts": [ { "$type": "Quill14.Draft, Quill14", "Name": "Scene 9", "Text": "Once upon a time", "Channel": 1 } ],
              "SpacingMs": 1700
            }
            """;

        [Theory]
        [InlineData("standalone")]
        [InlineData("koshome")]
        public void ConfigFromBeforePerCharacterKeepsOldBehaviour(string which)
        {
            var c = SettingsJson.Deserialize<Configuration>(which == "standalone" ? StandaloneBeforePerCharacter : KosHomeBeforePerCharacter)!;
            c.Normalize();

            Assert.NotNull(c.PerCharacter);
            Assert.Empty(c.PerCharacter);
            Assert.False(c.StepEcho);
            var global = which == "standalone" ? new Configuration().Continuation : " (more)";
            Assert.Equal(global, c.Continuation);
            // Every character falls back to the one global marker, and new drafts start without whole-post OOC.
            Assert.Equal(global, CharacterPrefs.Continuation(c.PerCharacter, 123456789UL, c.Continuation));
            Assert.False(CharacterPrefs.NewDraft(c.PerCharacter, 123456789UL, "New").WrapOoc);
            Assert.Equal(which == "standalone" ? "Scene 9" : "Scene 2", Assert.Single(c.Drafts).Name);
        }

        [Fact]
        public void PerCharacterNullOrNullEntriesAreCleanedUp()
        {
            const string json = """
                {
                  "$type": "KosHome.Apps.Quill14.Configuration, KosHome",
                  "PerCharacter": {
                    "$type": "System.Collections.Generic.Dictionary`2[[System.UInt64, System.Private.CoreLib],[KosHome.Apps.Quill14.CharacterDefaults, KosHome]], System.Private.CoreLib",
                    "1": null,
                    "2": { "$type": "KosHome.Apps.Quill14.CharacterDefaults, KosHome", "Continuation": " (2)", "WrapOoc": true }
                  }
                }
                """;
            var c = SettingsJson.Deserialize<Configuration>(json)!;
            c.Normalize();
            Assert.Equal([2UL], c.PerCharacter.Keys);
            Assert.Equal(" (2)", CharacterPrefs.Continuation(c.PerCharacter, 2UL, c.Continuation));
            Assert.True(CharacterPrefs.NewDraft(c.PerCharacter, 2UL, "New").WrapOoc);
            Assert.Equal(c.Continuation, CharacterPrefs.Continuation(c.PerCharacter, 1UL, c.Continuation));

            var nulled = SettingsJson.Deserialize<Configuration>("""{ "$type": "KosHome.Apps.Quill14.Configuration, KosHome", "PerCharacter": null }""")!;
            nulled.Normalize();
            Assert.NotNull(nulled.PerCharacter);
        }

        /// <summary>This machine's real settings files (KosHome's and the first standalone's), read in place; values are
        /// never printed or copied. A no-op where the files do not exist (CI).</summary>
        [Theory]
        [InlineData("KosHome")]
        [InlineData("")]
        public void LocalSettingsFilesLoad(string folder)
        {
            var appData = Environment.GetEnvironmentVariable("APPDATA");
            var path = appData is null ? null : Path.Combine(appData, "XIVLauncher", "pluginConfigs", folder, "Quill14.json");
            if (path is null || !File.Exists(path))
                return;
            var text = File.ReadAllText(path);
            var c = SettingsJson.Deserialize<Configuration>(text)!;
            var drafts = c.Drafts.Count;
            var templates = c.Templates.Count;
            c.Normalize();
            Assert.NotNull(c.PerCharacter);
            if (!text.Contains("\"PerCharacter\"", StringComparison.Ordinal))
                Assert.Empty(c.PerCharacter);
            Assert.Equal(templates, c.Templates.Count);
            Assert.Equal(Math.Max(1, drafts), c.Drafts.Count);
        }

        [Fact]
        public void OwnFileFirstThenKosHomeThenTheFirstStandalone()
        {
            var root = Path.Combine("C:", "cfg");
            var own = Path.Combine(root, "Quill14", "Quill14.json");
            Assert.Equal([own, Path.Combine(root, "KosHome", "Quill14.json"), Path.Combine(root, "Quill14.json")],
                         SettingsJson.Candidates(own, root));
        }
    }
}
